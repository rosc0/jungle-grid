'use client';

import { useEffect, useRef } from 'react';
import type { DrumEngine } from '../../audio/DrumEngine';
import { FIREFLY_GROUPS, createJungle, drawJungle } from './jungle';
import type { Energy, Jungle } from './jungle';
import styles from './JungleScene.module.css';
import Wordmark from './Wordmark';

/** Roughly how long each reaction takes to settle, in milliseconds. */
const SETTLE_MS: Energy = { kick: 90, snare: 130, hat: 80, crash: 350 };

const PARTS = Object.keys(SETTLE_MS) as (keyof Energy)[];

interface JungleSceneProps {
  engine: DrumEngine;
  isPlaying: boolean;
}

/** The header. Kicks, snares, hats and crashes each move something in the jungle. */
const JungleScene = ({ engine, isPlaying }: JungleSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const energy = useRef<Energy>({ kick: 0, snare: 0, hat: 0, crash: 0 });
  const litGroup = useRef(0);
  const jungle = useRef<Jungle | null>(null);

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
      jungle.current = createJungle(width, height);
      drawJungle(canvas.getContext('2d')!, jungle.current, energy.current, litGroup.current);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, []);

  // Animate only while the beat plays. Nothing runs when it's stopped.
  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !isPlaying) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const levels = energy.current;
    const unsubscribe = engine.onStep(({ families }) => {
      for (const family of families) {
        if (family !== 'fx') levels[family] = 1;
      }
      if (families.includes('hat')) litGroup.current = (litGroup.current + 1) % FIREFLY_GROUPS;
    });

    let frame = 0;
    let lastTime = performance.now();
    const animate = (time: number) => {
      const elapsed = Math.max(0, time - lastTime);
      lastTime = time;
      if (jungle.current) drawJungle(context, jungle.current, levels, litGroup.current);
      for (const part of PARTS) levels[part] *= Math.exp(-elapsed / SETTLE_MS[part]);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);

    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      for (const part of PARTS) levels[part] = 0;
      if (jungle.current) drawJungle(context, jungle.current, levels, litGroup.current);
    };
  }, [engine, isPlaying]);

  return (
    <header className={styles.scene}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden />
      <Wordmark className={styles.wordmark} />
    </header>
  );
};

export default JungleScene;
