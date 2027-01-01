'use client';

import { useId, useState } from 'react';
import { clamp } from '../../lib/pattern';
import Icon from './Icon';
import styles from './NumberField.module.css';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** How much the - and + buttons change it */
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}

/**
 * A number you can type or nudge. Typing only takes effect on Enter or when you leave the
 * field, so going from 170 to 90 never passes through 9.
 */
const NumberField = ({ label, value, min, max, step = 1, suffix, onChange }: NumberFieldProps) => {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    const number = Math.round(Number(draft));
    if (draft?.trim() && Number.isFinite(number)) onChange(clamp(number, min, max));
    setDraft(null);
  };
  const nudge = (amount: number) => onChange(clamp(value + amount, min, max));

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control}>
        <button
          type='button'
          aria-label={`Lower ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => nudge(-step)}
        >
          <Icon name='minus' size={12} />
        </button>
        <input
          id={id}
          inputMode='numeric'
          autoComplete='off'
          value={draft ?? `${value}${suffix ?? ''}`}
          onFocus={(event) => {
            setDraft(String(value));
            const input = event.target;
            requestAnimationFrame(() => input.select());
          }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              const next = clamp(value + (event.key === 'ArrowUp' ? 1 : -1), min, max);
              onChange(next);
              setDraft(String(next));
            }
          }}
        />
        <button
          type='button'
          aria-label={`Raise ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => nudge(step)}
        >
          <Icon name='plus' size={12} />
        </button>
      </div>
    </div>
  );
};

export default NumberField;
