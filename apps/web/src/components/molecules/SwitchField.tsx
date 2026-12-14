import { useId } from 'react';

/**
 * An on/off setting: name and one line on the left, the switch on the right. The whole row
 * is the touch target. `stateText` ("Ligado") says the state in words too, not only in color.
 */
export function SwitchField({
  label,
  line,
  checked,
  stateText,
  disabled = false,
  onChange,
}: {
  label: string;
  line: string;
  checked: boolean;
  stateText?: string;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  const id = useId();
  const track = checked ? 'bg-primaria' : disabled ? 'bg-borda' : 'bg-vazio-borda';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-line`}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className="flex min-h-toque-min w-full items-center justify-between gap-4 rounded-2xl bg-superficie px-4 py-3 text-left disabled:cursor-not-allowed"
    >
      <span className="flex min-w-0 flex-col">
        <span
          id={`${id}-label`}
          className={`text-lg leading-7 font-bold ${disabled ? 'text-texto-secundario' : 'text-texto'}`}
        >
          {label}
        </span>
        <span id={`${id}-line`} className="text-base leading-6 text-texto-secundario">
          {line}
        </span>
      </span>
      <span aria-hidden="true" className="flex shrink-0 flex-col items-center gap-1">
        <span className={`relative h-8 w-14 rounded-full ${track}`}>
          <span
            className={`absolute top-1 left-1 size-6 rounded-full bg-fundo shadow-sm transition-transform ${checked ? 'translate-x-6' : ''}`}
          />
        </span>
        {stateText && <span className="text-base leading-6 font-bold">{stateText}</span>}
      </span>
    </button>
  );
}
