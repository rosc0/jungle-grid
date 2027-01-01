import { MAX_BPM, MAX_STEPS, MIN_BPM, MIN_STEPS, STEPS_PER_BEAT } from '../../constants/limits';
import { PRESETS, createPattern } from '../../constants/presets';
import type { EditPattern } from '../../hooks/usePattern';
import { downloadFile } from '../../lib/download';
import { patternToMidi } from '../../lib/midi';
import type { Pattern } from '../../types/sequencer';
import Button from '../ui/Button';
import NumberField from '../ui/NumberField';
import styles from './Transport.module.css';

interface TransportProps {
  pattern: Pattern;
  edit: EditPattern;
  metronome: boolean;
  onToggleMetronome: () => void;
}

/** Settings and actions for the whole pattern. */
const Transport = ({ pattern, edit, metronome, onToggleMetronome }: TransportProps) => {
  const { bpm, swing, length } = pattern;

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
        {/* Works like a menu: it loads the pattern, then shows its label again. */}
        <select
          className={styles.preset}
          aria-label='Load a beat'
          value=''
          onChange={(event) =>
            edit({ type: 'load', pattern: createPattern(event.target.value) })
          }
        >
          <option value='' disabled>
            Load a beat
          </option>
          {Object.entries(PRESETS).map(([id, { name }]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <Button pressed={metronome} onClick={onToggleMetronome}>
          Metronome
        </Button>
        <Button onClick={() => edit({ type: 'clearSteps' })}>Clear steps</Button>
        <Button
          onClick={() => downloadFile(patternToMidi(pattern), 'jungle-grid.mid', 'audio/midi')}
        >
          Export MIDI
        </Button>
      </div>
    </div>
  );
};

export default Transport;
