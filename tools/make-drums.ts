/**
 * Makes the "Grumpy" drums from scratch. They're original sounds, so there's no sample pack
 * licence to worry about. Change a recipe below, then run `npm run drums`.
 */
import { writeFileSync } from 'node:fs';

const RATE = 44100;
const MAX_PEAK = 0.89;
const FADE_SECONDS = 0.01;

type Signal = Float64Array;
/** A level for each moment, in seconds */
type Curve = (t: number) => number;

// --- Building blocks ---------------------------------------------------------

const make = (seconds: number, at: Curve): Signal =>
  Float64Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE));

/** Falls by about two thirds every `time` seconds */
const decay = (time: number, delay = 0): Curve => (t) => (t < delay ? 0 : Math.exp(-(t - delay) / time));

/** Dives from one pitch to another, which is what makes a drum sound hit */
const dive = (from: number, to: number, time: number): Curve => (t) => to + (from - to) * Math.exp(-t / time);

const tone = (seconds: number, pitch: Curve, level: Curve, shape = Math.sin): Signal => {
  let phase = 0;
  return make(seconds, (t) => {
    phase += (2 * Math.PI * pitch(t)) / RATE;
    return shape(phase) * level(t);
  });
};

const square = (phase: number) => Math.sign(Math.sin(phase));

/** Hiss that's the same every time the script runs */
const hiss = (seconds: number, level: Curve, seed: number): Signal => {
  let state = seed * 7919;
  return make(seconds, (t) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return (((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 31 - 1) * level(t);
  });
};

/** Clashing square waves, the way old drum machines faked metal */
const metal = (seconds: number, base: number, level: Curve): Signal => {
  const ratios = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];
  const waves = ratios.map((ratio) => tone(seconds, () => base * ratio, () => 1 / ratios.length, square));
  return mix(...waves).map((value, i) => value * level(i / RATE));
};

const mix = (...signals: Signal[]): Signal => {
  const sum = new Float64Array(Math.max(...signals.map(({ length }) => length)));
  for (const signal of signals) signal.forEach((value, i) => (sum[i] += value));
  return sum;
};

const gain = (signal: Signal, amount: number) => signal.map((value) => value * amount);

/** Standard two-pole filters (from the Audio EQ Cookbook) */
const filter = (signal: Signal, type: 'low' | 'high' | 'band' | 'peak', frequency: number, q = 0.7, decibels = 0) => {
  const w = (2 * Math.PI * frequency) / RATE;
  const [cos, alpha, a] = [Math.cos(w), Math.sin(w) / (2 * q), 10 ** (decibels / 40)];
  const [b0, b1, b2, a0, a2] = {
    low: [(1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, 1 - alpha],
    high: [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alpha, 1 - alpha],
    band: [alpha, 0, -alpha, 1 + alpha, 1 - alpha],
    peak: [1 + alpha * a, -2 * cos, 1 - alpha * a, 1 + alpha / a, 1 - alpha / a],
  }[type];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return signal.map((x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - a2 * y2) / a0;
    [x1, x2, y1, y2] = [x, x1, y, y1];
    return y;
  });
};

const loudest = (signal: Signal) => signal.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);

/** Overdrive. The bias makes it lopsided, which sounds rougher. */
const drive = (signal: Signal, amount: number, bias = 0.15) => {
  const level = amount / loudest(signal);
  return signal.map((value) => Math.tanh(value * level + bias) - Math.tanh(bias));
};

/** Folds loud peaks back on themselves, for a tearing sound */
const fold = (signal: Signal, amount: number) => {
  const level = amount / loudest(signal);
  return signal.map((value) => Math.sin(value * level * (Math.PI / 2)));
};

/** Fewer samples and fewer volume steps, like an early sampler */
const crush = (signal: Signal, holdSamples: number, bits: number) => {
  const steps = 2 ** (bits - 1);
  const level = loudest(signal);
  return signal.map((_, i) => {
    const held = signal[i - (i % holdSamples)] / level;
    return Math.round(held * steps) / steps;
  });
};

/** A few quick echoes off nearby walls, cut short */
const room = (signal: Signal, amount: number, seconds: number, seed: number) => {
  const echoes = hiss(seconds, decay(seconds / 3), seed);
  const wet = new Float64Array(signal.length);
  for (let tap = 0; tap < echoes.length; tap += 61) {
    for (let i = tap; i < wet.length; i++) wet[i] += signal[i - tap] * echoes[tap];
  }
  return mix(signal, gain(filter(wet, 'high', 250), amount));
};

// --- Recipes -----------------------------------------------------------------

/** How loud each group is, in decibels over its first tenth of a second. Set to sit with the Amen hits. */
const LOUDNESS = { kick: -14, snare: -16, hat: -25, crash: -17, fx: -14 };

const DRUMS: Record<keyof typeof LOUDNESS, Record<string, () => Signal>> = {
  kick: {
    stomp: () => {
      const body = tone(0.42, dive(210, 47, 0.028), decay(0.13));
      const click = filter(hiss(0.42, decay(0.004), 1), 'high', 1800);
      return mix(filter(drive(body, 6), 'low', 3500), gain(drive(click, 3), 0.35));
    },
    punch: () => {
      const body = tone(0.26, dive(330, 54, 0.018), decay(0.075));
      const knock = tone(0.26, dive(900, 180, 0.008), decay(0.012));
      const click = filter(hiss(0.26, decay(0.007), 18), 'band', 3800, 0.6);
      return mix(drive(mix(body, gain(knock, 0.6)), 4), gain(drive(click, 3), 0.4));
    },
    boulder: () => {
      const body = tone(0.62, dive(150, 41, 0.045), decay(0.2));
      const rubble = filter(hiss(0.62, decay(0.05), 2), 'band', 420, 0.8);
      const grit = filter(hiss(0.62, decay(0.035), 19), 'band', 2600, 0.6);
      return mix(filter(fold(mix(body, gain(rubble, 0.7)), 1.7), 'low', 4200), gain(drive(grit, 3), 0.22));
    },
    crunchKick: () => {
      const body = tone(0.34, dive(260, 50, 0.022), decay(0.1));
      const grit = filter(hiss(0.34, decay(0.03), 3), 'band', 1500, 0.7);
      return filter(crush(mix(drive(body, 4), gain(drive(grit, 3), 0.5)), 5, 5), 'low', 9000);
    },
  },
  snare: {
    crack: () => {
      const body = mix(tone(0.32, dive(330, 198, 0.012), decay(0.06)), gain(tone(0.32, dive(520, 340, 0.01), decay(0.035)), 0.6));
      const wires = filter(hiss(0.32, (t) => decay(0.055)(t) + 0.9 * decay(0.006)(t), 4), 'high', 1400);
      const hit = mix(gain(drive(body, 3), 0.55), gain(drive(wires, 3.5), 0.95));
      return filter(room(hit, 0.04, 0.12, 5), 'peak', 3000, 0.8, 3);
    },
    slap: () => {
      const body = tone(0.26, dive(420, 225, 0.01), decay(0.045));
      const skin = filter(hiss(0.26, decay(0.035), 6), 'band', 2400, 0.6);
      return filter(mix(gain(fold(body, 2.1), 0.4), fold(skin, 2.4)), 'high', 140);
    },
    trashcan: () => {
      const lid = mix(...[312, 487, 741, 1130, 1687].map((pitch, i) => tone(0.42, () => pitch, decay(0.11 - i * 0.014))));
      const rattle = filter(hiss(0.42, decay(0.07), 7), 'high', 2200);
      const body = tone(0.42, dive(300, 185, 0.012), decay(0.05));
      const hit = mix(drive(mix(gain(lid, 0.4), gain(body, 0.7)), 3.5), drive(rattle, 3.5));
      return room(hit, 0.05, 0.14, 8);
    },
    crunchSnare: () => {
      const body = tone(0.3, dive(360, 205, 0.014), decay(0.055));
      const wires = hiss(0.3, decay(0.06), 9);
      const hit = mix(gain(drive(body, 3), 0.5), drive(filter(wires, 'high', 700), 3.5));
      return filter(crush(hit, 5, 4), 'high', 130);
    },
    gatedSnare: () => {
      const body = tone(0.34, dive(290, 178, 0.015), decay(0.07));
      const wires = filter(hiss(0.34, decay(0.08), 10), 'high', 900);
      const big = drive(room(mix(gain(body, 1.1), drive(wires, 3)), 0.3, 0.3, 11), 2.5);
      // Slammed shut, which is where the attitude comes from.
      return big.map((value, i) => value * (i / RATE < 0.21 ? 1 : decay(0.008, 0.21)(i / RATE)));
    },
    clap: () => {
      const hands: Curve = (t) =>
        [0, 0.011, 0.021].reduce((sum, start) => sum + decay(0.0045, start)(t), 0) + 0.8 * decay(0.06, 0.03)(t);
      return drive(filter(hiss(0.32, hands, 12), 'band', 1500, 0.9), 4);
    },
  },
  hat: {
    rust: () => drive(filter(metal(0.12, 540, decay(0.022)), 'high', 6500), 3),
    tick: () => drive(filter(mix(metal(0.07, 820, decay(0.009)), hiss(0.07, decay(0.006), 13)), 'high', 7500), 2.5),
    gritHat: () => filter(crush(filter(hiss(0.14, decay(0.026), 14), 'high', 5000), 3, 4), 'high', 4500),
    openRust: () => drive(filter(mix(metal(0.42, 510, decay(0.13)), gain(hiss(0.42, decay(0.11), 15), 0.3)), 'high', 5500), 3),
  },
  crash: {
    trashCrash: () => {
      const plate = mix(metal(0.95, 388, decay(0.26)), metal(0.95, 611, decay(0.2)));
      const wash = filter(hiss(0.95, (t) => decay(0.24)(t) + 0.7 * decay(0.02)(t), 16), 'high', 2500);
      return filter(drive(mix(plate, gain(wash, 0.5)), 3.5), 'high', 1300);
    },
  },
  fx: {
    impact: () => {
      const fall = tone(0.9, dive(120, 33, 0.12), decay(0.28));
      const blast = filter(hiss(0.9, decay(0.14), 17), 'low', 1400);
      return fold(mix(fall, gain(blast, 1.1)), 1.9);
    },
    zap: () => drive(filter(tone(0.24, dive(4200, 70, 0.035), decay(0.07), square), 'low', 7000), 3),
  },
};

// --- Writing the files -------------------------------------------------------

/** Average level of the first tenth of a second */
const loudness = (signal: Signal) => {
  const start = signal.subarray(0, RATE / 10);
  return Math.sqrt(start.reduce((sum, value) => sum + value * value, 0) / (RATE / 10));
};

/** Centre, level and fade a sound, then pack it as a 16-bit mono WAV. */
const toWav = (signal: Signal, decibels: number): Buffer => {
  const clean = filter(signal, 'high', 25);
  const level = Math.min(MAX_PEAK / loudest(clean), 10 ** (decibels / 20) / loudness(clean));
  const fade = FADE_SECONDS * RATE;
  const data = Buffer.alloc(clean.length * 2);
  clean.forEach((value, i) => {
    const closing = Math.min(1, (clean.length - 1 - i) / fade);
    data.writeInt16LE(Math.round(value * level * closing * 32767), i * 2);
  });

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // plain samples
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
};

let count = 0;
for (const [family, recipes] of Object.entries(DRUMS)) {
  for (const [name, recipe] of Object.entries(recipes)) {
    const file = `grumpy_${name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)}.wav`;
    const wav = toWav(recipe(), LOUDNESS[family as keyof typeof LOUDNESS]);
    writeFileSync(new URL(`../public/sounds/${file}`, import.meta.url), wav);
    count++;
  }
}
console.log(`Made ${count} drums.`);
