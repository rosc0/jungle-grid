import { useId, useState } from 'react';
import { SAMPLES } from '../../constants/samples';
import type { EditSong } from '../../hooks/useSong';
import { createId } from '../../lib/createId';
import type { Track } from '../../types/sequencer';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import SoundPicker from './SoundPicker';
import styles from './TrackPanel.module.css';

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
  const [isPicking, setIsPicking] = useState(false);

  /** Changes to the same field merge into one undo step. */
  const update = (patch: Partial<Pick<Track, 'name' | 'sampleId' | 'color'>>) =>
    edit(
      { type: 'updateTrack', trackId: track.id, patch },
      `${Object.keys(patch).join()}-${track.id}`
    );

  return (
    <div className={styles.panel}>
      <div className={styles.field}>
        <span id={`${id}-sound`} className={styles.label}>
          Sound
        </span>
        <Button
          className={styles.sound}
          aria-labelledby={`${id}-sound ${id}-choice`}
          aria-haspopup='dialog'
          onClick={() => setIsPicking(true)}
        >
          <span id={`${id}-choice`}>{SAMPLES[track.sampleId].label}</span>
          <Icon name='tune' size={12} />
        </Button>
        {isPicking && (
          <SoundPicker
            title={`Sound for ${track.name || 'this track'}`}
            value={track.sampleId}
            // Its own channel, so trying sounds doesn't cut off the loop.
            onHear={(sampleId) => onPreview({ ...track, id: 'audition', sampleId })}
            onChoose={(sampleId) => {
              if (sampleId !== track.sampleId) update({ sampleId });
              setIsPicking(false);
            }}
            onClose={() => setIsPicking(false)}
          />
        )}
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
