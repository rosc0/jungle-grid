import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { DrumEngine } from '../../audio/DrumEngine';
import type { EditSong } from '../../hooks/useSong';
import type { Pattern } from '../../types/sequencer';
import PixelSprite from '../scene/PixelSprite';
import Button from '../ui/Button';
import styles from './JamPads.module.css';
import { PADS, findTrack, spareTrack } from './pads';
import type { Pad } from './pads';

/**
 * A tap can land just before its step plays. Writing it down a moment later means the loop
 * has already gone past, so the same hit isn't heard twice.
 */
const WRITE_DELAY_MS = 180;

interface JamPadsProps {
  engine: DrumEngine;
  pattern: Pattern;
  partId: string;
  isPlaying: boolean;
  edit: EditSong;
  onClose: () => void;
}

/** Big animal drums to play by hand, over the beat or on their own. */
const JamPads = ({ engine, pattern, partId, isPlaying, edit, onClose }: JamPadsProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const pads = useRef<HTMLDivElement>(null);
  const take = useRef(0);

  const write = (pad: Pad) => {
    const heard = engine.nearestStep();
    if (!heard || heard.partId !== partId) return;
    const { step } = heard;
    const gesture = `jam-${take.current}`;
    const { plays } = pad;
    if ('note' in plays) {
      setTimeout(() => edit({ type: 'paintNote', synth: 'bass', start: step, end: step, note: plays }, gesture), WRITE_DELAY_MS);
      return;
    }
    const track = findTrack(pattern, plays);
    if (!track) return;
    setTimeout(
      () => edit({ type: 'paint', trackId: track.id, from: step, to: step, kind: 'hit' }, gesture),
      WRITE_DELAY_MS
    );
  };

  const hit = (index: number) => {
    const pad = PADS[index];
    const { plays } = pad;
    const sound =
      'note' in plays
        ? engine.tapBass(plays)
        : engine.tap(findTrack(pattern, plays) ?? spareTrack(plays.fallback));
    sound.catch((cause) => console.error('Could not play pad:', cause));
    if (isRecording && isPlaying) write(pad);

    // Restarts the bounce even when the last one hasn't finished.
    pads.current?.children[index]
      ?.querySelector('svg')
      ?.animate([{ transform: 'scale(1.25, 0.8)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
  };

  const latestHit = useRef(hit);
  useEffect(() => {
    latestHit.current = hit;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (PADS[index]) latestHit.current(index);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section className={styles.jam} aria-label='Jam'>
      <div ref={pads} className={styles.pads}>
        {PADS.map(({ name, sprite, color }, i) => (
          <button
            key={name}
            type='button'
            className={styles.pad}
            style={{ '--pad': color } as CSSProperties}
            onPointerDown={(event) => {
              if (event.button === 0) hit(i);
            }}
            onClick={(event) => {
              // Pointers play on the way down, which feels tighter. Only keyboards get here.
              if (event.detail === 0) hit(i);
            }}
            onContextMenu={(event) => event.preventDefault()}
          >
            <PixelSprite sprite={sprite} className={styles.sprite} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className={styles.controls}>
        <Button
          tone='hibiscus'
          pressed={isRecording}
          title='While the beat plays, write what you tap into it'
          onClick={() => {
            // Each take undoes in one go.
            take.current++;
            setIsRecording(!isRecording);
          }}
        >
          Record
        </Button>
        <p className={styles.hint} aria-live='polite'>
          {isRecording && !isPlaying && 'Press Play, then tap along.'}
          {isRecording && isPlaying && 'Recording your taps into the beat.'}
        </p>
        <Button onClick={onClose}>Back to the grid</Button>
      </div>
    </section>
  );
};

export default JamPads;
