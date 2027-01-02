import { LOWEST_MIDI_NOTE, WOBBLE_RATES } from '../constants/bass.ts';
import { noise } from '../lib/random.ts';
import type { BassSound } from '../types/sequencer.ts';

/** How loud the distorted signal can get before the curve runs out of room */
const DRIVE_HEADROOM = 8;
const ATTACK = 0.003;
const RELEASE = 0.012;
/** How quickly knob changes take hold. Fast, but slow enough not to click. */
const SMOOTHING = 0.015;

const frequencyOf = (note: number) => 440 * 2 ** ((LOWEST_MIDI_NOTE + note - 69) / 12);

/**
 * The dirt. Gentle input is rounded off, and loud input folds back on itself, which adds
 * the metallic harmonics that a plain overdrive doesn't have.
 */
const foldCurve = (() => {
  const size = 4097;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = ((i / (size - 1)) * 2 - 1) * DRIVE_HEADROOM;
    curve[i] = 0.75 * Math.tanh(x) + 0.25 * Math.sin(1.7 * x) * Math.tanh(Math.abs(x));
  }
  return curve;
})();

const softClipCurve = (() => {
  const size = 1025;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) curve[i] = Math.tanh(((i / (size - 1)) * 2 - 1) * 2);
  return curve;
})();

/**
 * A dirty Reese bass, played one note at a time.
 *
 *   three detuned saws > moving notches > dirt > low-pass filter > soft clip > high-pass ─┐
 *   sine at the same pitch, kept clean ───────────────────────────────────────────────────┴> out
 *
 * The sub skips the dirt so that the low end stays solid whatever the top is doing.
 * One voice runs for as long as the loop plays. Notes only open and close its volume.
 */
export class ReeseBass {
  private context: BaseAudioContext;
  private saws: OscillatorNode[];
  private subOscillator: OscillatorNode;
  private notches: BiquadFilterNode[];
  private filters: BiquadFilterNode[];
  private drive: GainNode;
  private makeUp: GainNode;
  private subGain: GainNode;
  private notchLfo: OscillatorNode;
  private notchDepth: GainNode;
  private wobbleLfo: OscillatorNode;
  private wobbleDepth: GainNode;
  /** Opened and closed by notes */
  private gate: GainNode;
  /** Dipped by kicks */
  private ducker: GainNode;
  private level: GainNode;
  private sound: BassSound;
  private isOpen = false;

  constructor(context: BaseAudioContext, output: AudioNode, sound: BassSound, bpm: number, startTime: number) {
    this.context = context;
    this.sound = sound;
    const gain = (value: number) => new GainNode(context, { gain: value });
    const filter = (type: BiquadFilterType, frequency: number, Q: number) =>
      new BiquadFilterNode(context, { type, frequency, Q });

    this.drive = gain(1);
    this.makeUp = gain(1);
    this.subGain = gain(0);
    this.gate = gain(0);
    this.ducker = gain(1);
    this.level = gain(1);

    // Spread to the sides, with the middle one steady.
    this.saws = [-0.55, 0, 0.55].map((pan) => {
      const saw = new OscillatorNode(context, { type: 'sawtooth' });
      saw.connect(gain(0.33)).connect(new StereoPannerNode(context, { pan })).connect(this.drive);
      return saw;
    });
    this.subOscillator = new OscillatorNode(context, { type: 'sine' });

    this.notches = [filter('peaking', 380, 1.6), filter('peaking', 1250, 2), filter('peaking', 3200, 2)];
    this.filters = [filter('lowpass', 800, 1), filter('lowpass', 800, 0.7)];
    const fold = new WaveShaperNode(context, { curve: foldCurve, oversample: '4x' });
    const softClip = new WaveShaperNode(context, { curve: softClipCurve, oversample: '2x' });
    const chain: AudioNode[] = [
      this.drive,
      ...this.notches,
      fold,
      this.makeUp,
      ...this.filters,
      softClip,
      filter('highpass', 85, 0.7),
      this.gate,
    ];
    chain.reduce((from, to) => from.connect(to));
    this.subOscillator.connect(this.subGain).connect(this.gate);
    this.gate.connect(this.ducker).connect(this.level).connect(output);

    // Detune is in cents, so the movement sounds even wherever the filters are set.
    this.notchLfo = new OscillatorNode(context, { type: 'sine' });
    this.notchDepth = gain(0);
    this.notchLfo.connect(this.notchDepth);
    for (const notch of this.notches) this.notchDepth.connect(notch.detune);
    this.wobbleLfo = new OscillatorNode(context, { type: 'sine' });
    this.wobbleDepth = gain(0);
    this.wobbleLfo.connect(this.wobbleDepth);
    for (const lowPass of this.filters) this.wobbleDepth.connect(lowPass.detune);

    this.applySound(sound, bpm, (param, value) => {
      param.value = value;
    });
    for (const oscillator of this.oscillators) oscillator.start(startTime);
  }

  /** Turn the knobs without restarting the note. */
  setSound(sound: BassSound, bpm: number) {
    this.sound = sound;
    const now = this.context.currentTime;
    this.applySound(sound, bpm, (param, value) => param.setTargetAtTime(value, now, SMOOTHING));
  }

  /** The seed decides how the Vary knob colours this note. */
  play(note: number, time: number, slide: boolean, seed: string) {
    const frequency = frequencyOf(note);
    const glide = slide && this.isOpen;
    for (const oscillator of [...this.saws, this.subOscillator]) {
      if (glide) {
        oscillator.frequency.setTargetAtTime(frequency, time, 0.004 + (this.sound.glide / 100) * 0.09);
      } else {
        // Ends any glide that's still going.
        oscillator.frequency.cancelScheduledValues(time);
        oscillator.frequency.setValueAtTime(frequency, time);
      }
    }
    if (!glide) {
      // A short dip, so that repeated notes are heard as separate.
      this.gate.gain.setTargetAtTime(0, Math.max(0, time - 0.008), 0.002);
      this.gate.gain.setTargetAtTime(1, time, ATTACK);
    }

    const amount = this.sound.vary / 100;
    const vary = (what: string, cents: number) => (noise(what, seed) * 2 - 1) * amount * cents;
    const filterShift = vary('filter', 2000);
    for (const lowPass of this.filters) lowPass.detune.setTargetAtTime(filterShift, time, 0.004);
    for (const [i, notch] of this.notches.entries()) {
      notch.detune.setTargetAtTime(vary(`notch${i}`, 1900), time, 0.004);
    }
    this.isOpen = true;
  }

  release(time: number) {
    if (!this.isOpen) return;
    this.gate.gain.setTargetAtTime(0, time, RELEASE);
    this.isOpen = false;
  }

  /** Dip for a kick, then come back over about an eighth note. */
  duck(time: number) {
    const depth = 1 - (this.sound.duck / 100) * 0.95;
    if (depth === 1) return;
    this.ducker.gain.setTargetAtTime(depth, time, 0.003);
    this.ducker.gain.setTargetAtTime(1, time + 0.05, 0.045);
  }

  /** Fade out and free everything. The voice can't be used again. */
  dispose(time = this.context.currentTime) {
    this.gate.gain.cancelScheduledValues(time);
    this.gate.gain.setTargetAtTime(0, time, RELEASE);
    const end = time + RELEASE * 8;
    this.subOscillator.onended = () => this.level.disconnect();
    for (const oscillator of this.oscillators) oscillator.stop(end);
  }

  private get oscillators() {
    return [...this.saws, this.subOscillator, this.notchLfo, this.wobbleLfo];
  }

  /** Turn knob positions into settings. */
  private applySound(sound: BassSound, bpm: number, set: (param: AudioParam, value: number) => void) {
    const detuneCents = (sound.detune / 100) ** 1.5 * 60;
    for (const [i, saw] of this.saws.entries()) set(saw.detune, (i - 1) * detuneCents);

    const motion = sound.motion / 100;
    set(this.notchLfo.frequency, 0.15 + motion * 1.1);
    set(this.notchDepth.gain, motion * 1500);
    for (const notch of this.notches) set(notch.gain, motion * -26);

    const dirt = sound.dirt / 100;
    const drive = 0.35 * 2 ** (dirt * 5.5);
    set(this.drive.gain, drive / DRIVE_HEADROOM);
    // Keep the loudness roughly level, so Dirt changes the tone and not the mix.
    set(this.makeUp.gain, 0.62 / Math.tanh(drive * 0.55) ** 0.9);

    const cutoff = 70 * 2 ** ((sound.filter / 100) * 7.6);
    const [first, second] = this.filters;
    set(first.frequency, cutoff);
    set(second.frequency, cutoff);
    // A low-pass filter's Q is in decibels.
    set(first.Q, (sound.reso / 100) * 20);
    set(second.Q, 0);

    set(this.wobbleLfo.frequency, bpm / 60 / WOBBLE_RATES[sound.rate].beats);
    set(this.wobbleDepth.gain, (sound.wobble / 100) * 3000);
    set(this.subGain.gain, (sound.sub / 100) * 0.45);
    set(this.level.gain, 0.38 * 10 ** (sound.level / 20));
  }
}
