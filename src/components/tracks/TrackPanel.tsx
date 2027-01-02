import { useId } from 'react';
import { FAMILY_LABELS, KIT_LABELS, SAMPLES } from '../../constants/samples';
import type { Kit, SampleFamily } from '../../constants/samples';
import type { EditSong } from '../../hooks/useSong';
import { createId } from '../../lib/createId';
import type { Track } from '../../types/sequencer';
import Button from '../ui/Button';
import styles from './TrackPanel.module.css';

/** Menus can't nest, so each heading names the kit and the kind: "Amen break: kicks". */
const SOUND_GROUPS = (Object.keys(KIT_LABELS) as Kit[]).flatMap((kit) =>
  (Object.keys(FAMILY_LABELS) as SampleFamily[]).map((family) => ({
    label: `${KIT_LABELS[kit]}: ${FAMILY_LABELS[family]}`,
    samples: Object.entries(SAMPLES).filter(
      ([, sample]) => sample.kit === kit && sample.family === family
    ),
  }))
);

interface TrackPanelProps {
  track: Track;
  canRemove: boolean;
  canDuplicate: boolean;
  edit: EditSong;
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
          {SOUND_GROUPS.map(({ label, samples }) => (
            <optgroup key={label} label={label}>
              {samples.map(([sampleId, sample]) => (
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
