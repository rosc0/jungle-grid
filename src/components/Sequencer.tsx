import { useCallback, useRef, useState } from 'react';
import { MAX_TRACKS, STEPS_PER_BAR } from '../constants/limits';
import { useDrumEngine } from '../hooks/useDrumEngine';
import { useInstall } from '../hooks/useInstall';
import { usePattern } from '../hooks/usePattern';
import { usePlayhead } from '../hooks/usePlayhead';
import { useShortcuts } from '../hooks/useShortcuts';
import { createId } from '../lib/createId';
import { audibleTracks, canFill } from '../lib/pattern';
import type { Brush, Track } from '../types/sequencer';
import Dock from './controls/Dock';
import Transport from './controls/Transport';
import JungleScene from './scene/JungleScene';
import styles from './Sequencer.module.css';
import BarTabs from './tracks/BarTabs';
import TrackRow from './tracks/TrackRow';
import Button from './ui/Button';
import Icon from './ui/Icon';

/** The whole app: wires the pattern and the audio engine to the controls. */
const Sequencer = () => {
  const {
    pattern,
    edit,
    undo,
    redo,
    canUndo,
    canRedo,
    isVisiting,
    keepShared,
    leaveShared,
    isLinkDamaged,
  } = usePattern();
  const install = useInstall();
  const { engine, isPlaying, togglePlay, metronome, toggleMetronome, error, dismissError } =
    useDrumEngine(pattern);
  const [brush, setBrush] = useState<Brush>('hit');
  const [selectedBar, setSelectedBar] = useState(0);
  const [fillVariant, setFillVariant] = useState(0);
  const [isLinkWarningOpen, setIsLinkWarningOpen] = useState(isLinkDamaged);
  const grid = useRef<HTMLDivElement>(null);

  const { tracks, length } = pattern;
  const audibleIds = new Set(audibleTracks(tracks).map((track) => track.id));
  // The selected bar disappears if the pattern gets shorter.
  const bar = Math.min(selectedBar, Math.ceil(length / STEPS_PER_BAR) - 1);

  usePlayhead(grid, engine, isPlaying);
  useShortcuts({ onPlayStop: togglePlay, onUndo: undo, onRedo: redo });

  const preview = useCallback(
    (track: Track) => {
      engine.preview(track).catch((cause) => console.error('Could not play sound:', cause));
    },
    [engine]
  );
  const previewIfStopped = useCallback(
    (track: Track) => {
      if (!isPlaying) preview(track);
    },
    [isPlaying, preview]
  );

  return (
    <>
      <JungleScene engine={engine} isPlaying={isPlaying} />

      <main className={styles.main}>
        <Dock
          isPlaying={isPlaying}
          onPlayStop={togglePlay}
          brush={brush}
          onBrushChange={setBrush}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
        />

        {isVisiting && (
          <section className={styles.notice} aria-label='Shared beat'>
            <p>This is a shared beat. Your own is safe, and changes here aren’t saved.</p>
            <Button onClick={leaveShared}>Back to mine</Button>
            <Button onClick={keepShared}>Replace mine with this</Button>
          </section>
        )}

        <div role='alert'>
          {isLinkWarningOpen && (
            <p className={styles.error}>
              That link is damaged, so this is your own beat. Ask for the link again.
              <Button onClick={() => setIsLinkWarningOpen(false)}>Dismiss</Button>
            </p>
          )}
          {error && (
            <p className={styles.error}>
              {error}
              <Button onClick={dismissError}>Dismiss</Button>
            </p>
          )}
        </div>

        <Transport
          pattern={pattern}
          edit={edit}
          metronome={metronome}
          onToggleMetronome={toggleMetronome}
          onInstall={install}
        />

        <BarTabs
          engine={engine}
          isPlaying={isPlaying}
          length={length}
          bar={bar}
          onBarChange={setSelectedBar}
          onRepeat={() => edit({ type: 'repeat' })}
          canFill={canFill(pattern)}
          onFill={() => {
            // Trying several fills in a row undoes in one go.
            edit({ type: 'fill', bar, variant: fillVariant }, `fill-${bar}`);
            setFillVariant(fillVariant + 1);
          }}
        />

        <div ref={grid} className={styles.tracks}>
          {tracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              isAudible={audibleIds.has(track.id)}
              bar={bar}
              length={length}
              brush={brush}
              canRemove={tracks.length > 1}
              canDuplicate={tracks.length < MAX_TRACKS}
              edit={edit}
              onPreview={preview}
              onStepAdded={previewIfStopped}
            />
          ))}
        </div>

        <Button
          className={styles.add}
          disabled={tracks.length >= MAX_TRACKS}
          onClick={() => edit({ type: 'addTrack', newId: createId() })}
        >
          <Icon name='plus' size={12} />
          Add track
        </Button>
      </main>
    </>
  );
};

export default Sequencer;
