import { STEPS_PER_BAR, STEPS_PER_BEAT } from '../constants/limits';
import { METRONOME_FILE, SAMPLES } from '../constants/samples';
import type { SampleFamily } from '../constants/samples';
import { audibleTracks, isSynthAudible } from '../lib/pattern';
import type { Section } from '../lib/song';
import { isNote } from '../lib/synth';
import { NO_FEEL, STEP_HITS, humanFeel, secondsPerStep, swingOffset } from '../lib/timing';
import type { BassNote, KeysNote, Pattern, Track } from '../types/sequencer';
import { ReeseBass } from './ReeseBass';
import { Rhodes } from './Rhodes';
import { startTicker } from './ticker';

/** How far ahead notes are queued. Long enough to ride out a busy main thread. */
const LOOKAHEAD_SECONDS = 0.12;
const START_DELAY_SECONDS = 0.06;
/** A tiny fade when one hit cuts off another, so it doesn't click. */
const CUT_SECONDS = 0.004;
const BASS_PREVIEW_SECONDS = 0.45;
const KEYS_PREVIEW_SECONDS = 0.6;

const SOUNDS_URL = `${import.meta.env.BASE_URL}sounds/`;

/** Sent when a step is actually heard, not when it's queued. */
export interface StepEvent {
  step: number;
  families: SampleFamily[];
  /** Which part of the song this step belongs to */
  partId: string;
  /** Where that part is in the sections being played */
  section: number;
  hasBass: boolean;
  hasKeys: boolean;
}

/** Sent when a pad is tapped. */
export type TapEvent = Pick<StepEvent, 'families' | 'hasBass' | 'hasKeys'>;

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  level: number;
  startTime: number;
}

interface PlayOptions {
  file: string;
  time: number;
  gain: number;
  rate?: number;
  /** A new hit cuts off the previous one on the same channel */
  channel: string;
}

/**
 * Plays patterns with the Web Audio API, one section after another, then starts again.
 * Looping a single part is just a song with one section.
 *
 * A ticker wakes up every 25ms and queues any steps due in the next 120ms on the audio
 * clock, so timing stays sample-accurate however busy the page is. The sections are read
 * fresh for each step, so edits, tempo and mutes apply without restarting the loop.
 */
export class DrumEngine {
  metronome = false;

  private currentSections: Section[];
  private context: AudioContext | null = null;
  private output: AudioNode | null = null;
  private files = new Map<string, Promise<ArrayBuffer>>();
  private buffers = new Map<string, AudioBuffer>();
  private voices = new Map<string, Voice>();
  private sources = new Set<AudioBufferSourceNode>();
  private listeners = new Set<(event: StepEvent) => void>();
  private tapListeners = new Set<(event: TapEvent) => void>();
  /** The last step to be heard, and when */
  private heard: (StepEvent & { time: number }) | null = null;
  private queue: (StepEvent & { time: number })[] = [];
  private bass: ReeseBass | null = null;
  private bassPreview: ReeseBass | null = null;
  private keys: Rhodes | null = null;
  /** Kept between previews, so that one note rings on into the next */
  private keysPreview: Rhodes | null = null;
  private section = 0;
  /** How many times the current section has played */
  private timesPlayed = 0;
  private nextStep = 0;
  /** How many times the loop has come round, so humanised hits differ each time */
  private pass = 0;
  private nextStepTime = 0;
  private stopTicker: (() => void) | null = null;
  private frame = 0;

  constructor(sections: Section[]) {
    this.currentSections = sections;
  }

  get sections() {
    return this.currentSections;
  }

  set sections(sections: Section[]) {
    const before = this.pattern;
    this.currentSections = sections;
    const { bass, keys, bpm } = this.pattern;
    if (before.bass.sound !== bass.sound || before.bpm !== bpm) this.bass?.setSound(bass.sound, bpm);
    if (before.keys.sound !== keys.sound || before.bpm !== bpm) this.keys?.setSound(keys.sound, bpm);
  }

  /** Every part shares one kit, tempo and instrument sounds, so any of them will do. */
  private get pattern() {
    return this.currentSections[0].pattern;
  }

  /** Start downloading the sounds a pattern needs. Safe to call before any tap. */
  preload() {
    for (const file of this.neededFiles()) this.fetchFile(file).catch(() => {});
  }

  /**
   * Start from the first step. Must be called from a tap or key press.
   * Resolves with the names of any sounds that couldn't be loaded.
   */
  async play(): Promise<string[]> {
    const context = await this.openContext();
    const failed = await this.loadSounds();
    if (this.stopTicker) return failed;

    this.section = 0;
    this.timesPlayed = 0;
    this.nextStep = 0;
    this.pass = 0;
    this.nextStepTime = context.currentTime + START_DELAY_SECONDS;
    this.stopTicker = startTicker(() => this.schedule());
    this.schedule();
    this.frame = requestAnimationFrame(this.emitHeardSteps);
    return failed;
  }

  stop() {
    this.stopTicker?.();
    this.stopTicker = null;
    cancelAnimationFrame(this.frame);
    this.queue = [];
    this.heard = null;
    for (const source of this.sources) source.stop();
    this.sources.clear();
    this.voices.clear();
    this.bass?.dispose();
    this.bass = null;
    this.keys?.dispose();
    this.keys = null;
  }

  /** Play a track's sound once, so you can hear it while the loop is stopped. */
  async preview(track: Track) {
    const context = await this.openContext();
    const { file } = SAMPLES[track.sampleId];
    await this.loadBuffer(file);
    this.playTrack(track, context.currentTime, 1);
  }

  /** Get audio going from a button press, so that the first pad tap isn't late. */
  async warmUp() {
    await this.openContext();
    await this.loadSounds();
  }

  /** Play a pad. Like a preview, but the jungle reacts too. */
  tap(track: Track) {
    this.emitTap({ families: [SAMPLES[track.sampleId].family], hasBass: false, hasKeys: false });
    return this.preview(track);
  }

  tapBass(note: BassNote) {
    this.emitTap({ families: [], hasBass: true, hasKeys: false });
    return this.previewBass(note);
  }

  onTap(listener: (event: TapEvent) => void) {
    this.tapListeners.add(listener);
    return () => {
      this.tapListeners.delete(listener);
    };
  }

  private emitTap(event: TapEvent) {
    for (const listener of this.tapListeners) listener(event);
  }

  /** The step closest to what's being heard right now, which may be the one about to play. */
  nearestStep(): { partId: string; step: number } | null {
    if (!this.context || !this.heard) return null;
    const now = this.heardTime(this.context);
    const closest = [this.heard, ...this.queue].reduce((best, step) =>
      Math.abs(step.time - now) < Math.abs(best.time - now) ? step : best
    );
    return { partId: closest.partId, step: closest.step };
  }

  private heardTime(context: AudioContext) {
    return context.currentTime - (context.outputLatency || 0);
  }

  /** Play one bass note, so you can hear it while the loop is stopped. */
  async previewBass({ note }: BassNote) {
    const context = await this.openContext();
    const { bass, bpm } = this.pattern;
    this.bassPreview?.dispose();
    const start = context.currentTime + CUT_SECONDS;
    const voice = new ReeseBass(context, this.output!, bass.sound, bpm, start);
    voice.play(note, start, false, `preview-${start}`);
    voice.dispose(start + BASS_PREVIEW_SECONDS);
    this.bassPreview = voice;
  }

  async previewKeys(note: KeysNote) {
    const context = await this.openContext();
    const { keys, bpm } = this.pattern;
    const start = context.currentTime + CUT_SECONDS;
    if (this.keysPreview) this.keysPreview.setSound(keys.sound, bpm);
    else this.keysPreview = new Rhodes(context, this.output!, keys.sound, bpm, start);
    this.keysPreview.play(note, start);
    this.keysPreview.release(start + KEYS_PREVIEW_SECONDS);
  }

  /** Load any sounds the current pattern uses that aren't ready yet. */
  async loadSounds(): Promise<string[]> {
    if (!this.context) {
      this.preload();
      return [];
    }
    const files = this.neededFiles();
    const results = await Promise.allSettled(files.map((file) => this.loadBuffer(file)));
    return files.filter((_, i) => results[i].status === 'rejected').map(labelForFile);
  }

  onStep(listener: (event: StepEvent) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // --- Loading -------------------------------------------------------------

  private neededFiles() {
    const files = this.pattern.tracks.map((track) => SAMPLES[track.sampleId].file);
    return [...new Set([METRONOME_FILE, ...files])];
  }

  private async openContext() {
    if (!this.context) {
      // On iPhone, treat this as music so it plays with the ring switch on silent.
      const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
      if (audioSession) audioSession.type = 'playback';

      this.context = new AudioContext({ latencyHint: 'interactive' });
      // Catch the peaks when several loud hits land together.
      const limiter = this.context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      limiter.connect(this.context.destination);
      this.output = limiter;
    }
    // Covers "suspended", and "interrupted" on iOS after a phone call.
    if (this.context.state !== 'running') await this.context.resume();
    return this.context;
  }

  private fetchFile(file: string) {
    let request = this.files.get(file);
    if (!request) {
      request = fetch(SOUNDS_URL + file).then((response) => {
        if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
        return response.arrayBuffer();
      });
      // Forget failures, so the next attempt tries again.
      request.catch(() => this.files.delete(file));
      this.files.set(file, request);
    }
    return request;
  }

  private async loadBuffer(file: string) {
    if (!this.context || this.buffers.has(file)) return;
    const data = await this.fetchFile(file);
    // Decoding empties the data it's given, so hand over a copy.
    this.buffers.set(file, await this.context.decodeAudioData(data.slice(0)));
    this.files.delete(file);
  }

  // --- Scheduling ----------------------------------------------------------

  private schedule() {
    if (!this.context) return;
    const now = this.context.currentTime;
    // After a long pause (e.g. the laptop slept), carry on from now instead of catching up.
    if (this.nextStepTime < now - 0.25) this.nextStepTime = now + START_DELAY_SECONDS;

    while (this.nextStepTime < now + LOOKAHEAD_SECONDS) {
      // Sections can be removed, and parts shortened, while they play.
      if (this.section >= this.sections.length) this.section = 0;
      const { pattern } = this.sections[this.section];
      if (this.nextStep >= pattern.length) this.nextStep = 0;
      this.playStep(this.section, this.nextStep, this.nextStepTime);
      this.nextStepTime += secondsPerStep(pattern.bpm);
      this.nextStep++;
      if (this.nextStep >= pattern.length) this.startNextPass();
    }
  }

  private startNextPass() {
    this.nextStep = 0;
    this.pass++;
    this.timesPlayed++;
    if (this.timesPlayed < this.sections[this.section].times) return;
    this.timesPlayed = 0;
    this.section = (this.section + 1) % this.sections.length;
  }

  private playStep(section: number, step: number, gridTime: number) {
    const { partId, pattern } = this.sections[section];
    const { bpm, swing, humanise } = pattern;
    const stepSeconds = secondsPerStep(bpm);
    const time = gridTime + swingOffset(step, swing) * stepSeconds;
    const families: SampleFamily[] = [];

    for (const track of audibleTracks(pattern)) {
      const kind = track.steps[step];
      if (kind === 'off') continue;
      families.push(SAMPLES[track.sampleId].family);
      const feel = humanise ? humanFeel(track.id, step, this.pass) : NO_FEEL;
      for (const { offset, velocity } of STEP_HITS[kind]) {
        this.playTrack(track, time + feel.delay + offset * stepSeconds, velocity * feel.velocity);
      }
    }

    this.playBass(pattern, step, time);
    this.playKeys(pattern, step, time);
    if (families.includes('kick')) this.bass?.duck(time);

    if (this.metronome && step % STEPS_PER_BEAT === 0) {
      this.playSound({
        file: METRONOME_FILE,
        time: gridTime,
        gain: 1.6,
        rate: step % STEPS_PER_BAR === 0 ? 2 : 1.5,
        channel: 'metronome',
      });
    }

    const hasBass = isSynthAudible(pattern, 'bass') && pattern.bass.steps[step] !== 'off';
    const hasKeys = isSynthAudible(pattern, 'keys') && pattern.keys.steps[step] !== 'off';
    this.queue.push({ step, time, families, partId, section, hasBass, hasKeys });
  }

  private playBass(pattern: Pattern, step: number, time: number) {
    const { bass, bpm } = pattern;
    const current = isSynthAudible(pattern, 'bass') ? bass.steps[step] : 'off';
    if (current === 'off') {
      this.bass?.release(time);
    } else if (isNote(current)) {
      // Made when first needed, so beats without bass cost nothing extra.
      this.bass ??= new ReeseBass(this.context!, this.output!, bass.sound, bpm, time);
      this.bass.play(current.note, time, current.slide, `${this.pass}-${step}`);
    }
  }

  private playKeys(pattern: Pattern, step: number, time: number) {
    const { keys, bpm } = pattern;
    const current = isSynthAudible(pattern, 'keys') ? keys.steps[step] : 'off';
    if (current === 'off') {
      this.keys?.release(time);
    } else if (isNote(current)) {
      this.keys ??= new Rhodes(this.context!, this.output!, keys.sound, bpm, time);
      this.keys.play(current, time);
    }
  }

  private playTrack(track: Track, time: number, velocity: number) {
    const { file, family } = SAMPLES[track.sampleId];
    this.playSound({
      file,
      time,
      gain: velocity * 10 ** (track.level / 20),
      rate: 2 ** (track.pitch / 12),
      // Hats share a channel, so a closed hat cuts off an open one like a real pair.
      channel: family === 'hat' ? 'hats' : track.id,
    });
  }

  private playSound({ file, time, gain, rate = 1, channel }: PlayOptions) {
    const buffer = this.buffers.get(file);
    if (!this.context || !this.output || !buffer) return;

    const previous = this.voices.get(channel);
    if (previous && previous.startTime < time) {
      previous.gain.gain.setValueAtTime(previous.level, time);
      previous.gain.gain.linearRampToValueAtTime(0, time + CUT_SECONDS);
      previous.source.stop(time + CUT_SECONDS);
    }

    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gainNode = this.context.createGain();
    gainNode.gain.value = gain;
    source.connect(gainNode).connect(this.output);
    source.start(time);

    this.voices.set(channel, { source, gain: gainNode, level: gain, startTime: time });
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      gainNode.disconnect();
    };
  }

  /** Tell listeners about queued steps once they reach the speakers. */
  private emitHeardSteps = () => {
    if (!this.context || !this.stopTicker) return;
    const heardTime = this.heardTime(this.context);
    while (this.queue.length > 0 && this.queue[0].time <= heardTime) {
      const event = this.queue.shift()!;
      this.heard = event;
      for (const listener of this.listeners) listener(event);
    }
    this.frame = requestAnimationFrame(this.emitHeardSteps);
  };
}

const labelForFile = (file: string) =>
  Object.values(SAMPLES).find((sample) => sample.file === file)?.label ?? 'Metronome';
