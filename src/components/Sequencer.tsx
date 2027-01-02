import { useCallback, useMemo, useRef, useState } from 'react';
import { MAX_TRACKS, STEPS_PER_BAR } from '../constants/limits';
import { createPattern } from '../constants/presets';
import { useDrumEngine } from '../hooks/useDrumEngine';
import { useInstall } from '../hooks/useInstall';
import { useSong } from '../hooks/useSong';
import { usePlayhead } from '../hooks/usePlayhead';
import { useShortcuts } from '../hooks/useShortcuts';
import { createId } from '../lib/createId';
import { toPadHabitsUrl } from '../lib/padHabits';
import { audibleTracks, canFill, isSynthAudible } from '../lib/pattern';
import { activePart, songSections } from '../lib/song';
import type { BassNote, Brush, KeysNote, Track } from '../types/sequencer';
import Dock from './controls/Dock';
import Transport from './controls/Transport';
import JamPads from './jam/JamPads';
import { spareTrack } from './jam/pads';
import JungleScene from './scene/JungleScene';
import styles from './Sequencer.module.css';
import SongPanel from './song/SongPanel';
import BassTrack from './synth/BassTrack';
import KeysTrack from './synth/KeysTrack';
import BarTabs from './tracks/BarTabs';
import SoundPicker from './tracks/SoundPicker';
import TrackRow from './tracks/TrackRow';
import Button from './ui/Button';
import Icon from './ui/Icon';

/** The whole app: wires the song and the audio engine to the controls. */
const Sequencer = () => {
  const {
    song,
    edit,
    selectPart,
    undo,
    redo,
    canUndo,
    canRedo,
    isVisiting,
    keepShared,
    leaveShared,
    isLinkDamaged,
  } = useSong();
  const part = activePart(song);
  const { pattern } = part;
  const hasManyParts = song.parts.length > 1;
  const [wantsSong, setWantsSong] = useState(hasManyParts);
  const isSongMode = wantsSong && hasManyParts;
  const sections = useMemo(() => {
    if (isSongMode) return songSections(song);
    const { id, pattern: loop } = activePart(song);
    return [{ partId: id, pattern: loop, times: 1 }];
  }, [isSongMode, song]);

  const [isJamming, setIsJamming] = useState(false);
  const install = useInstall();
  const { engine, isPlaying, togglePlay, metronome, toggleMetronome, error, dismissError } =
    useDrumEngine(sections);
  const [brush, setBrush] = useState<Brush>('hit');
  const [selectedBar, setSelectedBar] = useState(0);
  const [fillVariant, setFillVariant] = useState(0);
  const [isLinkWarningOpen, setIsLinkWarningOpen] = useState(isLinkDamaged);
  const [isAdding, setIsAdding] = useState(false);
  const grid = useRef<HTMLDivElement>(null);

  const { tracks, length } = pattern;
  const audibleIds = new Set(audibleTracks(pattern).map((track) => track.id));
  // The selected bar disappears if the pattern gets shorter.
  const bar = Math.min(selectedBar, Math.ceil(length / STEPS_PER_BAR) - 1);

  usePlayhead(grid, engine, isPlaying, part.id);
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

  const previewBass = useCallback(
    (note: BassNote) => {
      engine.previewBass(note).catch((cause) => console.error('Could not play bass:', cause));
    },
    [engine]
  );

  const previewKeys = useCallback(
    (note: KeysNote) => {
      engine.previewKeys(note).catch((cause) => console.error('Could not play keys:', cause));
    },
    [engine]
  );

  return (
    <>
      <JungleScene
        engine={engine}
        pattern={pattern}
        isPlaying={isPlaying}
        isJamming={isJamming}
      />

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

        {isJamming && (
          <JamPads
            engine={engine}
            pattern={pattern}
            partId={part.id}
            isPlaying={isPlaying}
            edit={edit}
            onClose={() => setIsJamming(false)}
          />
        )}

        {/* Hidden rather than removed, so it's as you left it when you come back. */}
        <div className={styles.editor} hidden={isJamming}>
          <Transport
            pattern={pattern}
            song={song}
            isSongMode={isSongMode}
            edit={edit}
            onLoadBeat={(beatId) => {
              edit({ type: 'load', pattern: createPattern(beatId) });
              setSelectedBar(0);
            }}
            metronome={metronome}
            onToggleMetronome={toggleMetronome}
            onInstall={install}
            onJam={() => {
              setIsJamming(true);
              engine.warmUp().catch((cause) => console.error('Could not start audio:', cause));
            }}
            onPlayAsGame={() => {
              // Both would be playing at once otherwise.
              if (isPlaying) togglePlay();
              window.open(toPadHabitsUrl(song, pattern, isSongMode), '_blank', 'noopener');
            }}
          />

          <SongPanel
            engine={engine}
            song={song}
            isPlaying={isPlaying}
            isSongMode={isSongMode}
            onSongModeChange={setWantsSong}
            onSelectPart={selectPart}
            edit={edit}
          />

          <BarTabs
            engine={engine}
            isPlaying={isPlaying}
            partId={part.id}
            length={length}
            bar={bar}
            onBarChange={setSelectedBar}
            onRepeat={() => edit({ type: 'repeat' })}
            onRemoveBar={() => edit({ type: 'removeBar', bar })}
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
            <BassTrack
              bass={pattern.bass}
              isAudible={isSynthAudible(pattern, 'bass')}
              isPlaying={isPlaying}
              bar={bar}
              length={length}
              edit={edit}
              onPreview={previewBass}
            />
            <KeysTrack
              keys={pattern.keys}
              isAudible={isSynthAudible(pattern, 'keys')}
              isPlaying={isPlaying}
              bar={bar}
              length={length}
              edit={edit}
              onPreview={previewKeys}
            />
          </div>

          <Button
            className={styles.add}
            disabled={tracks.length >= MAX_TRACKS}
            aria-haspopup='dialog'
            onClick={() => setIsAdding(true)}
          >
            <Icon name='plus' size={12} />
            Add track
          </Button>
          {isAdding && (
            <SoundPicker
              title='Sound for the new track'
              value={null}
              onHear={(sampleId) => preview(spareTrack(sampleId))}
              onChoose={(sampleId) => {
                edit({ type: 'addTrack', newId: createId(), sampleId });
                setIsAdding(false);
              }}
              onClose={() => setIsAdding(false)}
            />
          )}
        </div>
      </main>
    </>
  );
};

export default Sequencer;
