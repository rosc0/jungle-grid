import { CHORDS, LOWEST_KEYS_MIDI_NOTE } from '../constants/keys.ts';
import { noise } from '../lib/random.ts';
import type { KeysNote, KeysSound } from '../types/sequencer.ts';

const ATTACK = 0.002;
const SMOOTHING = 0.02;
const REVERB_SECONDS = 2.4;
/** The tine is a stiff metal rod, so it rings far above the note it belongs to. */
const TINE_RATIO = 14;

const frequencyOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const warmCurve = (() => {
  const size = 1025;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    // Lopsided, like the pickup on the real thing.
    curve[i] = Math.tanh(2.2 * x + 0.25) - Math.tanh(0.25);
  }
  return curve;
})();

interface Voice {
  level: GainNode;
  oscillators: OscillatorNode[];
}

/**
 * A Rhodes-style electric piano.
 *
 * Each note is two sine waves, and each of those is wobbled very fast by another sine (FM).
 * The pair at the note's own pitch is the warm body, and the pair far above it is the bell
 * of the tine. Then everything goes through warmth, tone, tremolo, echo and reverb.
 */
export class Rhodes {
  private context: BaseAudioContext;
  private input: GainNode;
  private tone: BiquadFilterNode;
  private tremolo: OscillatorNode;
  private tremoloDepth: GainNode;
  private echo: DelayNode;
  private echoRepeat: GainNode;
  private echoSend: GainNode;
  private spaceSend: GainNode;
  private level: GainNode;
  private fader: GainNode;
  private sound: KeysSound;
  private held: Voice[] = [];
  private voices = new Set<Voice>();

  constructor(context: BaseAudioContext, output: AudioNode, sound: KeysSound, bpm: number, startTime: number) {
    this.context = context;
    this.sound = sound;
    const gain = (value: number) => new GainNode(context, { gain: value });

    this.input = gain(0.2);
    this.tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2000, Q: 0 });
    this.level = gain(1);
    this.fader = gain(1);
    // Leaves the lows to the bass.
    const lowCut = new BiquadFilterNode(context, { type: 'highpass', frequency: 130, Q: 0 });
    const warmth = new WaveShaperNode(context, { curve: warmCurve, oversample: '2x' });
    const panner = new StereoPannerNode(context);
    this.input.connect(warmth).connect(lowCut).connect(this.tone).connect(panner).connect(this.level);

    this.tremolo = new OscillatorNode(context, { frequency: 4.6 });
    this.tremoloDepth = gain(0);
    this.tremolo.connect(this.tremoloDepth).connect(panner.pan);
    this.tremolo.start(startTime);

    this.echo = new DelayNode(context, { maxDelayTime: 2 });
    this.echoRepeat = gain(0.45);
    this.echoSend = gain(0);
    const echoTone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2200, Q: 0 });
    panner.connect(this.echoSend).connect(this.echo).connect(echoTone).connect(this.level);
    echoTone.connect(this.echoRepeat).connect(this.echo);

    const reverb = new ConvolverNode(context, { buffer: this.makeRoom() });
    this.spaceSend = gain(0);
    panner.connect(this.spaceSend).connect(reverb).connect(this.level);
    echoTone.connect(this.spaceSend);

    this.level.connect(this.fader).connect(output);
    this.applySound(sound, bpm, (param, value) => {
      param.value = value;
    });
  }

  setSound(sound: KeysSound, bpm: number) {
    this.sound = sound;
    const now = this.context.currentTime;
    this.applySound(sound, bpm, (param, value) => param.setTargetAtTime(value, now, SMOOTHING));
  }

  play({ note, chord }: KeysNote, time: number) {
    this.release(time);
    const { notes } = CHORDS[chord];
    // Chords are only a little louder than single notes.
    const loudness = 1 / notes.length ** 0.7;
    this.held = notes.map((interval, i) =>
      // Fingers never land all at once.
      this.strike(LOWEST_KEYS_MIDI_NOTE + note + interval, time + i * 0.004, loudness)
    );
  }

  /** Let go of the keys. Notes fade at the speed set by Ring. */
  release(time: number) {
    const fade = 0.03 + (this.sound.ring / 100) ** 2 * 0.9;
    for (const { level, oscillators } of this.held) {
      level.gain.setTargetAtTime(0, time + 0.02, fade);
      for (const oscillator of oscillators) oscillator.stop(time + 0.02 + fade * 7);
    }
    this.held = [];
  }

  /** Fade out and free everything. It can't be played again. */
  dispose() {
    const now = this.context.currentTime;
    this.fader.gain.setTargetAtTime(0, now, 0.03);
    for (const { oscillators } of this.voices) {
      for (const oscillator of oscillators) oscillator.stop(now + 0.25);
    }
    this.tremolo.onended = () => this.fader.disconnect();
    this.tremolo.stop(now + 0.25);
  }

  private strike(midi: number, time: number, loudness: number): Voice {
    const { context } = this;
    const frequency = frequencyOf(midi);
    const level = new GainNode(context, { gain: 0 });
    // Low notes ring for longer, as they do on the real thing.
    const ringing = 1.5 * 2 ** ((60 - midi) / 24);
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(loudness, time + ATTACK);
    level.gain.setTargetAtTime(loudness * 0.12, time + ATTACK, ringing);
    level.connect(this.input);

    /** Two sines, one bending the other. More bend is brighter, and it fades as the note rings. */
    const pair = (ratio: number, bend: number, bendFade: number, output: number, outputFade: number) => {
      const carrier = new OscillatorNode(context, { frequency });
      const modulator = new OscillatorNode(context, { frequency: frequency * ratio });
      const depth = new GainNode(context, { gain: 0 });
      depth.gain.setValueAtTime(bend * frequency, time);
      depth.gain.setTargetAtTime(bend * frequency * 0.15, time, bendFade);
      const amount = new GainNode(context, { gain: 0 });
      amount.gain.setValueAtTime(output, time);
      amount.gain.setTargetAtTime(0, time, outputFade);
      modulator.connect(depth).connect(carrier.frequency);
      carrier.connect(amount).connect(level);
      for (const oscillator of [carrier, modulator]) oscillator.start(time);
      return [carrier, modulator];
    };

    const bright = this.sound.tone / 100;
    const bell = this.sound.bell / 100;
    const body = pair(1, 0.5 + bright * 1.3, 0.45, 0.85, 30);
    // The very highest tines would only be fizz.
    const tine = frequency * TINE_RATIO < 15000 ? pair(TINE_RATIO, bell * 1.6, 0.12, bell * 0.5, 0.35) : [];
    const voice = { level, oscillators: [...body, ...tine] };
    this.voices.add(voice);
    body[0].onended = () => {
      level.disconnect();
      this.voices.delete(voice);
    };
    return voice;
  }

  /** Noise that dies away is all a simple reverb needs. */
  private makeRoom() {
    const { sampleRate } = this.context;
    const length = Math.round(REVERB_SECONDS * sampleRate);
    const room = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
    for (let channel = 0; channel < 2; channel++) {
      const data = room.getChannelData(channel);
      let smooth = 0;
      let seed = Math.round(noise('room', channel) * 2 ** 31);
      for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
        const progress = i / length;
        // Gets darker as it fades, like a real space.
        smooth += (seed / 0x40000000 - 1 - smooth) * (0.5 - progress * 0.4);
        data[i] = smooth * (1 - progress) ** 3 * Math.min(1, i / (0.012 * sampleRate));
      }
    }
    return room;
  }

  /** Turn knob positions into settings. */
  private applySound(sound: KeysSound, bpm: number, set: (param: AudioParam, value: number) => void) {
    const drive = sound.drive / 100;
    set(this.input.gain, 0.12 * 2 ** (drive * 3.6));
    set(this.tone.frequency, 500 * 2 ** ((sound.tone / 100) * 4.6));
    set(this.tremoloDepth.gain, (sound.tremolo / 100) * 0.75);
    // Three steps behind, which dodges in and out of the beat.
    set(this.echo.delayTime, Math.min(2, (60 / bpm) * 0.75));
    set(this.echoSend.gain, (sound.echo / 100) * 0.6);
    set(this.echoRepeat.gain, 0.25 + (sound.echo / 100) * 0.35);
    set(this.spaceSend.gain, (sound.space / 100) * 1.1);
    // Takes back the loudness that Drive adds.
    set(this.level.gain, 0.9 * 2 ** (drive * -2.1) * 10 ** (sound.level / 20));
  }
}
