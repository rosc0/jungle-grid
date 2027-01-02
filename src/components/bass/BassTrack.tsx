import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  BASS_COLOR,
  BASS_KNOBS,
  BASS_KNOB_IDS,
  BASS_SOUNDS,
  DEFAULT_BASS_SOUND,
  DEFAULT_NOTE,
  WOBBLE_RATES,
} from '../../constants/bass';
import type { EditSong } from '../../hooks/useSong';
import type { Bass, BassKnob, BassNote } from '../../types/sequencer';
import rowStyles from '../tracks/TrackRow.module.css';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Knob from '../ui/Knob';
import BassRow from './BassRow';
import styles from './BassTrack.module.css';
import NotePicker from './NotePicker';

/** The ones you reach for while playing. They sit beside the notes, where the drums' are. */
const ROW_KNOBS: BassKnob[] = ['filter', 'level'];
const PANEL_KNOBS = BASS_KNOB_IDS.filter((id) => !ROW_KNOBS.includes(id));

interface BassTrackProps {
  bass: Bass;
  isAudible: boolean;
  isPlaying: boolean;
  bar: number;
  length: number;
  edit: EditSong;
  onPreview: (note: BassNote) => void;
}

/** The Reese: a row of notes, the keys to paint them with, and the sound's knobs. */
const BassTrack = ({ bass, isAudible, isPlaying, bar, length, edit, onPreview }: BassTrackProps) => {
  const [isOpen, setIsOpen] = useState(true);
  const [brush, setBrush] = useState<BassNote>({ note: DEFAULT_NOTE, slide: false });
  const panelId = useId();
  const { sound } = bass;

  const renderKnob = (id: BassKnob) => {
    const { label, hint, min, max } = BASS_KNOBS[id];
    return (
      <Knob
        key={id}
        label={label}
        hint={hint}
        accessibleLabel={`Bass ${label.toLowerCase()}`}
        unit={id === 'level' ? 'decibels' : ''}
        min={min}
        max={max}
        value={sound[id]}
        resetValue={DEFAULT_BASS_SOUND[id]}
        format={id === 'rate' ? (rate) => WOBBLE_RATES[rate].label : undefined}
        onChange={(value, gesture) => edit({ type: 'updateBass', patch: { [id]: value } }, gesture)}
      />
    );
  };

  return (
    <section
      className={rowStyles.track}
      style={{ '--color': BASS_COLOR } as CSSProperties}
      aria-label='Bass'
      data-audible={isAudible}
      data-open={isOpen}
    >
      <div className={rowStyles.head}>
        <button
          type='button'
          className={rowStyles.name}
          title='Hear the bass'
          onClick={() => onPreview(brush)}
        >
          <span className={rowStyles.chip} />
          <span className={rowStyles.text}>Bass</span>
        </button>
        <Button
          className={rowStyles.toggle}
          tone='hibiscus'
          pressed={bass.muted}
          aria-label='Mute Bass'
          title='Mute'
          onClick={() => edit({ type: 'toggleBassMute' })}
        >
          M
        </Button>
        <Button
          className={rowStyles.toggle}
          pressed={bass.soloed}
          aria-label='Solo Bass'
          title='Solo'
          onClick={() => edit({ type: 'toggleBassSolo' })}
        >
          S
        </Button>
        <Button
          className={rowStyles.toggle}
          aria-label='Bass settings'
          aria-expanded={isOpen}
          aria-controls={panelId}
          title='Notes and sound'
          onClick={() => setIsOpen(!isOpen)}
        >
          <Icon name={isOpen ? 'close' : 'tune'} />
        </Button>
      </div>

      <div className={rowStyles.steps}>
        <BassRow
          steps={bass.steps}
          bar={bar}
          length={length}
          brush={brush}
          edit={edit}
          onNoteAdded={() => {
            if (!isPlaying) onPreview(brush);
          }}
        />
      </div>

      <div className={rowStyles.knobs}>{ROW_KNOBS.map(renderKnob)}</div>

      <div id={panelId} className={`${rowStyles.panel} ${styles.panel}`} hidden={!isOpen}>
        <NotePicker
          value={brush}
          onChange={(next) => {
            setBrush(next);
            if (!isPlaying) onPreview(next);
          }}
        />
        <div className={styles.sound}>
          {/* Works like a menu: it sets the knobs, then shows its label again. */}
          <select
            className={styles.preset}
            aria-label='Load a bass sound'
            value=''
            onChange={(event) =>
              edit({ type: 'updateBass', patch: BASS_SOUNDS[event.target.value].sound })
            }
          >
            <option value='' disabled>
              Bass sounds
            </option>
            {Object.entries(BASS_SOUNDS).map(([id, { name }]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <div className={styles.knobs}>
            {PANEL_KNOBS.map(renderKnob)}
          </div>
        </div>
      </div>
    </section>
  );
};

export default BassTrack;
