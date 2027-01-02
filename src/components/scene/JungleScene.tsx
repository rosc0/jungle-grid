import { useEffect, useRef } from 'react';
import type { DrumEngine } from '../../audio/DrumEngine';
import type { SampleFamily } from '../../constants/samples';
import { moodOf } from '../../lib/mood';
import type { Mood } from '../../lib/mood';
import type { Pattern } from '../../types/sequencer';
import { FIREFLY_GROUPS, VISITORS, createJungle, drawJungle } from './jungle';
import type { Energy, Frame, Jungle } from './jungle';
import styles from './JungleScene.module.css';
import Wordmark from './Wordmark';

/** Roughly how long each reaction takes to settle, in milliseconds. */
const SETTLE_MS: Energy = { kick: 90, snare: 130, hat: 80, crash: 350, bass: 130 };
/** How quickly animals arrive and leave */
const ARRIVE_MS = 220;

const PARTS = Object.keys(SETTLE_MS) as (keyof Energy)[];

interface JungleSceneProps {
  engine: DrumEngine;
  /** The part on screen. While a song plays, the scene follows the part being heard. */
  pattern: Pattern;
  isPlaying: boolean;
  /** Pads are being tapped, so the scene needs to react without the beat */
  isJamming: boolean;
}

/** The header. Everything you hear moves something, and the beat decides who turns up. */
const JungleScene = ({ engine, pattern, isPlaying, isJamming }: JungleSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const jungle = useRef<Jungle | null>(null);
  const mood = useRef<Mood | null>(null);
  const frame = useRef<Frame>({
    energy: { kick: 0, snare: 0, hat: 0, crash: 0, bass: 0 },
    litGroup: 0,
    rain: 0,
    visitors: { croc: 0, monkey: 0, jaguar: 0 },
    time: 0,
  });
  const isLive = isPlaying || isJamming;

  const draw = useRef(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context && jungle.current) drawJungle(context, jungle.current, frame.current);
  });

  /** Night changes the whole backdrop. Everything else is read on each frame. */
  const changeMood = useRef((next: Mood) => {
    mood.current = next;
    frame.current.rain = next.rain;
    const { current } = jungle;
    if (current && current.isNight !== next.isNight) {
      jungle.current = createJungle(current.width, current.height, next.isNight);
    }
  });

  // When nothing's moving, animals simply appear.
  useEffect(() => {
    if (isPlaying) return;
    const next = moodOf(pattern);
    changeMood.current(next);
    if (isJamming) return;
    for (const visitor of VISITORS) frame.current.visitors[visitor] = next[visitor] ? 1 : 0;
    draw.current();
  }, [pattern, isPlaying, isJamming]);

  // Redraw the jungle at a whole number of screen pixels per "pixel" when the size changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const scale = parseInt(getComputedStyle(canvas).getPropertyValue('--scene-pixel'), 10) || 4;
      const width = Math.ceil(canvas.parentElement!.clientWidth / scale);
      const height = Math.round(canvas.parentElement!.clientHeight / scale);
      if (width === 0 || (jungle.current?.width === width && jungle.current.height === height)) {
        return;
      }
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width * scale}px`;
      canvas.style.height = `${height * scale}px`;
      jungle.current = createJungle(width, height, mood.current?.isNight ?? false);
      draw.current();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, []);

  // Animate only while there's something to hear. Nothing runs when it's quiet.
  useEffect(() => {
    if (!isLive) return;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const state = frame.current;
    const drawFrame = draw.current;
    const { energy, visitors } = state;
    const react = (families: SampleFamily[], hasBass: boolean) => {
      for (const family of families) {
        if (family !== 'fx') energy[family] = 1;
      }
      if (hasBass) energy.bass = 1;
      if (families.includes('hat')) state.litGroup = (state.litGroup + 1) % FIREFLY_GROUPS;
    };

    let heard: Pattern | null = null;
    const unsubscribe = [
      engine.onStep(({ families, hasBass, section }) => {
        const next = engine.sections[section]?.pattern;
        if (next && next !== heard) {
          heard = next;
          changeMood.current(moodOf(next));
          if (isStill) {
            for (const visitor of VISITORS) visitors[visitor] = mood.current![visitor] ? 1 : 0;
            draw.current();
          }
        }
        if (!isStill) react(families, hasBass);
      }),
      engine.onTap(({ families, hasBass }) => {
        if (!isStill) react(families, hasBass);
      }),
    ];

    let request = 0;
    let lastTime = performance.now();
    const animate = (time: number) => {
      const elapsed = Math.max(0, time - lastTime);
      lastTime = time;
      state.time += elapsed;
      for (const visitor of VISITORS) {
        const target = mood.current?.[visitor] ? 1 : 0;
        const gap = target - visitors[visitor];
        visitors[visitor] =
          Math.abs(gap) < 0.02 ? target : visitors[visitor] + gap * (1 - Math.exp(-elapsed / ARRIVE_MS));
      }
      draw.current();
      for (const part of PARTS) energy[part] *= Math.exp(-elapsed / SETTLE_MS[part]);
      request = requestAnimationFrame(animate);
    };
    if (!isStill) request = requestAnimationFrame(animate);

    return () => {
      for (const stop of unsubscribe) stop();
      cancelAnimationFrame(request);
      for (const part of PARTS) energy[part] = 0;
      drawFrame();
    };
  }, [engine, isLive]);

  return (
    <header className={styles.scene}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden />
      <Wordmark className={styles.wordmark} />
    </header>
  );
};

export default JungleScene;
