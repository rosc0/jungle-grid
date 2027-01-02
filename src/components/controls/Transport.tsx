import { useMemo } from 'react';
import { MAX_BPM, MAX_STEPS, MIN_BPM, MIN_STEPS, STEPS_PER_BEAT } from '../../constants/limits';
import { PRESETS } from '../../constants/presets';
import type { EditSong } from '../../hooks/useSong';
import { downloadFile } from '../../lib/download';
import { patternsToMidi } from '../../lib/midi';
import { toShareHash } from '../../lib/shareLink';
import { isBeatEdited, songSections } from '../../lib/song';
import type { Pattern, Song } from '../../types/sequencer';
import Button from '../ui/Button';
import NumberField from '../ui/NumberField';
import PresetSelect from '../ui/PresetSelect';
import ShareButton from './ShareButton';
import styles from './Transport.module.css';

interface TransportProps {
  /** The part on screen */
  pattern: Pattern;
  song: Song;
  isSongMode: boolean;
  edit: EditSong;
  onLoadBeat: (beatId: string) => void;
  metronome: boolean;
  onToggleMetronome: () => void;
  /** Missing when the browser can't install the app, or already has */
  onInstall: (() => void) | null;
  onJam: () => void;
  onPlayAsGame: () => void;
}

/** Settings and actions for the whole pattern. */
const Transport = ({
  pattern,
  song,
  isSongMode,
  edit,
  onLoadBeat,
  metronome,
  onToggleMetronome,
  onInstall,
  onJam,
  onPlayAsGame,
}: TransportProps) => {
  const { bpm, swing, humanise, length } = pattern;
  const isEdited = useMemo(() => isBeatEdited(song), [song]);

  const exportMidi = () => {
    const patterns = isSongMode
      ? songSections(song).flatMap((section) => Array<Pattern>(section.times).fill(section.pattern))
      : [pattern];
    downloadFile(patternsToMidi(patterns), 'jungle-grid.mid', 'audio/midi');
  };

  return (
    <div className={styles.transport}>
      <div className={styles.numbers}>
        <NumberField
          label='Tempo'
          value={bpm}
          min={MIN_BPM}
          max={MAX_BPM}
          onChange={(value) => edit({ type: 'updateSettings', patch: { bpm: value } }, 'tempo')}
        />
        <NumberField
          label='Swing'
          value={swing}
          min={0}
          max={100}
          step={5}
          suffix='%'
          onChange={(value) => edit({ type: 'updateSettings', patch: { swing: value } }, 'swing')}
        />
        <NumberField
          label='Steps'
          value={length}
          min={MIN_STEPS}
          max={MAX_STEPS}
          step={STEPS_PER_BEAT}
          onChange={(value) => edit({ type: 'updateSettings', patch: { length: value } }, 'steps')}
        />
      </div>

      <div className={styles.actions}>
        <PresetSelect
          className={styles.beat}
          label='Load a beat'
          placeholder='Load a beat'
          options={PRESETS}
          value={pattern.beatId}
          isEdited={isEdited}
          onChange={onLoadBeat}
        />
        <Button
          pressed={humanise}
          title='Play slightly late and uneven, like a person would'
          onClick={() => edit({ type: 'updateSettings', patch: { humanise: !humanise } })}
        >
          Humanise
        </Button>
        <Button pressed={metronome} onClick={onToggleMetronome}>
          Metronome
        </Button>
        <Button onClick={() => edit({ type: 'clearSteps' })}>Clear steps</Button>
        <Button onClick={exportMidi}>Export MIDI</Button>
        <ShareButton getHash={() => toShareHash(song)} />
        <Button title='Play along on big animal pads' onClick={onJam}>
          Jam
        </Button>
        <Button title='Opens this beat as a level in a finger-drumming game' onClick={onPlayAsGame}>
          Play in Pad Habits
        </Button>
        {onInstall && <Button onClick={onInstall}>Install app</Button>}
      </div>
    </div>
  );
};

export default Transport;
