import styles from './PresetSelect.module.css';

interface PresetSelectProps {
  label: string;
  /** Shown when nothing has been chosen */
  placeholder: string;
  options: Record<string, { name: string }>;
  value: string | null;
  /** It's been changed since it was chosen */
  isEdited: boolean;
  onChange: (id: string) => void;
  className?: string;
}

/**
 * A menu of starting points that shows the one in use. Once it's been edited, the menu
 * says so, and choosing the same one again puts it back.
 */
const PresetSelect = ({
  label,
  placeholder,
  options,
  value,
  isEdited,
  onChange,
  className = '',
}: PresetSelectProps) => {
  const chosen = value === null ? undefined : options[value];
  return (
    <select
      className={`${styles.select} ${className}`}
      aria-label={label}
      value={chosen && !isEdited ? value! : ''}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value='' disabled hidden>
        {chosen ? `${chosen.name} (edited)` : placeholder}
      </option>
      {Object.entries(options).map(([id, { name }]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
};

export default PresetSelect;
