import { useId } from 'react';
import { FAMILY_LABELS, SAMPLES } from '../../constants/samples';
import type { SampleFamily } from '../../constants/samples';
import type { EditPattern } from '../../hooks/usePattern';
import { createId } from '../../lib/createId';
import type { Track } from '../../types/sequencer';
import Button from '../ui/Button';
import styles from './TrackPanel.module.css';

const FAMILIES = Object.keys(FAMILY_LABELS) as SampleFamily[];

interface TrackPanelProps {
  track: Track;
  canRemove: boolean;
  canDuplicate: boolean;
  edit: EditPattern;
  onPreview: (track: Track) => void;
}

/** Settings you change now and then: sound, name, colour, duplicate and delete. */
const TrackPanel = ({ track, canRemove, canDuplicate, edit, onPreview }: TrackPanelProps) => {
  const id = useId();

  /** Changes to the same field merge into one undo step. */
  const update = (patch: Partial<Pick<Track, 'name' | 'sampleId' | 'color'>>) =>
    edit(
      { type: 'updateTrack', trackId: track.id, patch },
      `${Object.keys(patch).join()}-${track.id}`
    );

  return (
    <div className={styles.panel}>
      <div className={styles.field}>
        <label htmlFor={`${id}-sound`}>Sound</label>
        <select
          id={`${id}-sound`}
          value={track.sampleId}
          onChange={(event) => {
            const sampleId = event.target.value;
            update({ sampleId });
            onPreview({ ...track, sampleId });
          }}
        >
          {FAMILIES.map((family) => (
            <optgroup key={family} label={FAMILY_LABELS[family]}>
              {Object.entries(SAMPLES)
                .filter(([, sample]) => sample.family === family)
                .map(([sampleId, sample]) => (
                  <option key={sampleId} value={sampleId}>
                    {sample.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          value={track.name}
          maxLength={24}
          autoComplete='off'
          onChange={(event) => update({ name: event.target.value })}
          onBlur={() => {
            if (!track.name.trim()) update({ name: SAMPLES[track.sampleId].label });
          }}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-colour`}>Colour</label>
        <input
          id={`${id}-colour`}
          type='color'
          value={track.color}
          onChange={(event) => update({ color: event.target.value })}
        />
      </div>
      <div className={styles.actions}>
        <Button
          disabled={!canDuplicate}
          onClick={() => edit({ type: 'duplicateTrack', trackId: track.id, newId: createId() })}
        >
          Duplicate
        </Button>
        <Button
          disabled={!canRemove}
          onClick={() => edit({ type: 'removeTrack', trackId: track.id })}
        >
          Delete
        </Button>
      </div>
    </div>
  );
};

export default TrackPanel;
