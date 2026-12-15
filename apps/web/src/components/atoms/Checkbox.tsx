import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

/**
 * A checkbox alone in a 48px target, named by `label`, for tables. `mixed`: only part of what it
 * stands for is checked (a dash, and screen readers say it). Drawn with the app's colors: in the
 * dark theme the browser's own dash is white on white.
 */
export function Checkbox({
  label,
  checked,
  mixed = false,
  disabled = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // the browser clears it on every click, so it is set again after each render
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  });
  return (
    <label
      className={`relative inline-flex size-12 shrink-0 items-center justify-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <input
        ref={input}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className={`size-6 cursor-[inherit] appearance-none rounded-md border-2 ${
          checked || mixed ? 'border-primaria bg-primaria' : disabled ? 'border-borda' : 'border-texto-secundario'
        }`}
      />
      <span aria-hidden="true" className="pointer-events-none absolute text-texto-sobre-primaria">
        {mixed ? (
          <span className="block h-[3px] w-3 rounded-full bg-current" />
        ) : (
          checked && <Icon name="check" size={18} />
        )}
      </span>
    </label>
  );
}
