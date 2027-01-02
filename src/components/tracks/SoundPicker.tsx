import { useId, useLayoutEffect, useRef, useState } from 'react';
import { FAMILY_LABELS, KIT_LABELS, SAMPLES } from '../../constants/samples';
import type { Kit, SampleFamily } from '../../constants/samples';
import Button from '../ui/Button';
import styles from './SoundPicker.module.css';

const KITS = (Object.keys(KIT_LABELS) as Kit[]).map((kit) => ({
  kit,
  families: (Object.keys(FAMILY_LABELS) as SampleFamily[]).map((family) => ({
    family,
    samples: Object.entries(SAMPLES).filter(
      ([, sample]) => sample.kit === kit && sample.family === family
    ),
  })),
}));

interface SoundPickerProps {
  title: string;
  /** The sound in use, or null when there isn't one yet */
  value: string | null;
  /** Play a sound without choosing it */
  onHear: (sampleId: string) => void;
  onChoose: (sampleId: string) => void;
  onClose: () => void;
}

/** A pop-up for trying out drum sounds. Nothing changes until you press OK. */
const SoundPicker = ({ title, value, onHear, onChoose, onClose }: SoundPickerProps) => {
  const [selected, setSelected] = useState(value);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const current = element.querySelector<HTMLElement>('[aria-pressed="true"]');
    current?.focus();
    current?.scrollIntoView({ block: 'center' });
    // Closing it gives focus back to the button that opened it.
    return () => element.close();
  }, []);

  return (
    // Clicking outside is an extra for pointers. Keyboards have Escape and Cancel.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // The content fills the dialog, so only the area around it gets here.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.content}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>

        <div className={styles.sounds}>
          {KITS.map(({ kit, families }) => (
            <section key={kit} aria-label={KIT_LABELS[kit]}>
              <h3 className={styles.kit}>{KIT_LABELS[kit]}</h3>
              {families.map(({ family, samples }) => (
                <div key={family} className={styles.family}>
                  <h4>{FAMILY_LABELS[family]}</h4>
                  <div className={styles.tiles}>
                    {samples.map(([sampleId, { label }]) => (
                      <Button
                        key={sampleId}
                        className={styles.tile}
                        pressed={sampleId === selected}
                        onClick={() => {
                          setSelected(sampleId);
                          onHear(sampleId);
                        }}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>

        <div className={styles.actions}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            tone='mango'
            disabled={selected === null}
            onClick={() => {
              if (selected !== null) onChoose(selected);
            }}
          >
            OK
          </Button>
        </div>
      </div>
    </dialog>
  );
};

export default SoundPicker;
