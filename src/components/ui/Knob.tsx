import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { clamp } from '../../lib/pattern';
import styles from './Knob.module.css';

/** Dragging this far covers the knob's whole range. */
const DRAG_RANGE_PX = 160;
const SWEEP_DEGREES = 270;
const KEY_STEPS: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 6, PageDown: -6 };

interface KnobProps {
  label: string;
  /** Name for screen readers, e.g. "Kick pitch" */
  accessibleLabel: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  /** What the knob does, shown on hover */
  hint?: string;
  /** Where a double-click takes it */
  resetValue?: number;
  format?: (value: number) => string;
  /** Edits from the same drag share a gesture, so they undo together */
  onChange: (value: number, gesture?: string) => void;
}

/** Drag up or down to turn, double-click to reset, or use the arrow keys. */
const Knob = ({
  label,
  accessibleLabel,
  value,
  min,
  max,
  unit,
  hint,
  resetValue = 0,
  format,
  onChange,
}: KnobProps) => {
  const drag = useRef<{ startY: number; startValue: number; gesture: string } | null>(null);

  const set = (next: number, gesture?: string) => {
    const rounded = clamp(Math.round(next), min, max);
    if (rounded !== value) onChange(rounded, gesture);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      startY: event.clientY,
      startValue: value,
      gesture: `knob-${accessibleLabel}-${event.timeStamp}`,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const { startY, startValue, gesture } = drag.current;
    set(startValue + ((startY - event.clientY) / DRAG_RANGE_PX) * (max - min), gesture);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    set(value + step);
  };

  // A plus sign only means something when the knob can also go below zero.
  const text = format?.(value) ?? `${value > 0 && min < 0 ? '+' : ''}${value}`;
  const turn = ((value - min) / (max - min) - 0.5) * SWEEP_DEGREES;

  return (
    <div className={styles.knob}>
      <div
        className={styles.dial}
        role='slider'
        tabIndex={0}
        aria-label={accessibleLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${text} ${unit}`.trim()}
        title={`${hint ? `${hint}. ` : ''}Drag up or down. Double-click to reset.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => set(resetValue)}
        onKeyDown={handleKeyDown}
      >
        <span className={styles.pointer} style={{ transform: `rotate(${turn}deg)` }} />
      </div>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{text}</span>
    </div>
  );
};

export default Knob;
