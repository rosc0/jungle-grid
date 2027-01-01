'use client';

import { memo, useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { LEVEL_RANGE, PITCH_RANGE } from '../../constants/limits';
import { SAMPLES } from '../../constants/samples';
import type { EditPattern } from '../../hooks/usePattern';
import type { Brush, Track } from '../../types/sequencer';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Knob from '../ui/Knob';
import StepRow from './StepRow';
import TrackPanel from './TrackPanel';
import styles from './TrackRow.module.css';

interface TrackRowProps {
  track: Track;
  /** False when muted, or when another track is soloed */
  isAudible: boolean;
  bar: number;
  length: number;
  brush: Brush;
  canRemove: boolean;
  canDuplicate: boolean;
  edit: EditPattern;
  /** Plays the track's sound, whether or not the loop is running */
  onPreview: (track: Track) => void;
  /** Plays the track's sound only while the loop is stopped */
  onStepAdded: (track: Track) => void;
}

const TrackRow = ({
  track,
  isAudible,
  bar,
  length,
  brush,
  canRemove,
  canDuplicate,
  edit,
  onPreview,
  onStepAdded,
}: TrackRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const { id, name } = track;

  return (
    <section className={styles.track} aria-label={name} data-audible={isAudible} data-open={isOpen}>
      <div className={styles.head}>
        <button
          type='button'
          className={styles.name}
          style={{ '--color': track.color } as CSSProperties}
          title={`Hear ${SAMPLES[track.sampleId].label}`}
          onClick={() => onPreview(track)}
        >
          <span className={styles.chip} />
          <span className={styles.text}>{name}</span>
        </button>
        <Button
          className={styles.toggle}
          tone='hibiscus'
          pressed={track.muted}
          aria-label={`Mute ${name}`}
          title='Mute'
          onClick={() => edit({ type: 'toggleMute', trackId: id })}
        >
          M
        </Button>
        <Button
          className={styles.toggle}
          pressed={track.soloed}
          aria-label={`Solo ${name}`}
          title='Solo'
          onClick={() => edit({ type: 'toggleSolo', trackId: id })}
        >
          S
        </Button>
        <Button
          className={styles.toggle}
          aria-label={`${name} settings`}
          aria-expanded={isOpen}
          aria-controls={panelId}
          title='Sound, name and colour'
          onClick={() => setIsOpen(!isOpen)}
        >
          <Icon name={isOpen ? 'close' : 'tune'} />
        </Button>
      </div>

      <div className={styles.steps}>
        <StepRow
          track={track}
          bar={bar}
          length={length}
          brush={brush}
          edit={edit}
          onPreview={onStepAdded}
        />
      </div>

      <div className={styles.knobs}>
        <Knob
          label='Pitch'
          accessibleLabel={`${name} pitch`}
          unit='semitones'
          value={track.pitch}
          {...PITCH_RANGE}
          onChange={(pitch, gesture) =>
            edit({ type: 'updateTrack', trackId: id, patch: { pitch } }, gesture)
          }
        />
        <Knob
          label='Level'
          accessibleLabel={`${name} level`}
          unit='decibels'
          value={track.level}
          {...LEVEL_RANGE}
          onChange={(level, gesture) =>
            edit({ type: 'updateTrack', trackId: id, patch: { level } }, gesture)
          }
        />
      </div>

      <div id={panelId} className={styles.panel} hidden={!isOpen}>
        {isOpen && (
          <TrackPanel
            track={track}
            canRemove={canRemove}
            canDuplicate={canDuplicate}
            edit={edit}
            onPreview={onPreview}
          />
        )}
      </div>
    </section>
  );
};

export default memo(TrackRow);
