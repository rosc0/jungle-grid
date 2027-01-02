import { useId, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { KnobSpec } from '../../constants/bass';
import type { EditSong } from '../../hooks/useSong';
import type { PatternAction } from '../../lib/pattern';
import type { SynthId } from '../../types/sequencer';
import rowStyles from '../tracks/TrackRow.module.css';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Knob from '../ui/Knob';
import styles from './SynthTrack.module.css';

interface SynthTrackProps<KnobId extends string> {
  synth: SynthId;
  name: string;
  color: string;
  muted: boolean;
  soloed: boolean;
  isAudible: boolean;
  sound: Record<KnobId, number>;
  knobs: Record<KnobId, KnobSpec>;
  /** The ones you reach for while playing. They sit beside the notes, where the drums' are. */
  rowKnobs: KnobId[];
  /** Where a double-click takes each knob */
  defaults: Record<KnobId, number>;
  presets: Record<string, { name: string; sound: Record<KnobId, number> }>;
  /** For knobs that don't show a plain number */
  formats?: Partial<Record<KnobId, (value: number) => string>>;
  row: ReactNode;
  picker: ReactNode;
  edit: EditSong;
  onHear: () => void;
}

/** What the bass and keys have in common: a row of notes, a note picker and knobs. */
const SynthTrack = <KnobId extends string>({
  synth,
  name,
  color,
  muted,
  soloed,
  isAudible,
  sound,
  knobs,
  rowKnobs,
  defaults,
  presets,
  formats,
  row,
  picker,
  edit,
  onHear,
}: SynthTrackProps<KnobId>) => {
  const [isOpen, setIsOpen] = useState(true);
  const panelId = useId();
  const lowerName = name.toLowerCase();
  const panelKnobs = (Object.keys(knobs) as KnobId[]).filter((id) => !rowKnobs.includes(id));

  // Each instrument only ever changes its own knobs, which the types can't see from here.
  const updateSound = (patch: object, gesture?: string) =>
    edit({ type: 'updateSound', synth, patch } as PatternAction, gesture);

  const renderKnob = (id: KnobId) => {
    const { label, hint, min, max } = knobs[id];
    return (
      <Knob
        key={id}
        label={label}
        hint={hint}
        accessibleLabel={`${name} ${label.toLowerCase()}`}
        unit={id === 'level' ? 'decibels' : ''}
        min={min}
        max={max}
        value={sound[id]}
        resetValue={defaults[id]}
        format={formats?.[id]}
        onChange={(value, gesture) => updateSound({ [id]: value }, gesture)}
      />
    );
  };

  return (
    <section
      className={rowStyles.track}
      style={{ '--color': color } as CSSProperties}
      aria-label={name}
      data-audible={isAudible}
      data-open={isOpen}
    >
      <div className={rowStyles.head}>
        <button type='button' className={rowStyles.name} title={`Hear the ${lowerName}`} onClick={onHear}>
          <span className={rowStyles.chip} />
          <span className={rowStyles.text}>{name}</span>
        </button>
        <Button
          className={rowStyles.toggle}
          tone='hibiscus'
          pressed={muted}
          aria-label={`Mute ${name}`}
          title='Mute'
          onClick={() => edit({ type: 'toggleSynthMute', synth })}
        >
          M
        </Button>
        <Button
          className={rowStyles.toggle}
          pressed={soloed}
          aria-label={`Solo ${name}`}
          title='Solo'
          onClick={() => edit({ type: 'toggleSynthSolo', synth })}
        >
          S
        </Button>
        <Button
          className={rowStyles.toggle}
          aria-label={`${name} settings`}
          aria-expanded={isOpen}
          aria-controls={panelId}
          title='Notes and sound'
          onClick={() => setIsOpen(!isOpen)}
        >
          <Icon name={isOpen ? 'close' : 'tune'} />
        </Button>
      </div>

      <div className={rowStyles.steps}>{row}</div>
      <div className={rowStyles.knobs}>{rowKnobs.map(renderKnob)}</div>

      <div id={panelId} className={`${rowStyles.panel} ${styles.panel}`} hidden={!isOpen}>
        {picker}
        <div className={styles.sound}>
          {/* Works like a menu: it sets the knobs, then shows its label again. */}
          <select
            className={styles.preset}
            aria-label={`Load a ${lowerName} sound`}
            value=''
            onChange={(event) => updateSound(presets[event.target.value].sound)}
          >
            <option value='' disabled>
              {name} sounds
            </option>
            {Object.entries(presets).map(([id, preset]) => (
              <option key={id} value={id}>
                {preset.name}
              </option>
            ))}
          </select>
          <div className={styles.knobs}>{panelKnobs.map(renderKnob)}</div>
        </div>
      </div>
    </section>
  );
};

export default SynthTrack;
