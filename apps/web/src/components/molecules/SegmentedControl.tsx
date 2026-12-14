export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/** Two or more mutually exclusive options shown side by side (like tabs). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-superficie p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={[
              'min-h-12 rounded-lg px-2 text-base font-semibold transition-colors',
              selected ? 'bg-superficie-elevada text-texto shadow-sm' : 'text-texto-secundario hover:text-texto',
            ].join(' ')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
