import { type InputHTMLAttributes, useId } from 'react';

/** A checkbox with its label (the whole row is the touch target, 48px high) and an optional hint. */
export function CheckboxField({
  label,
  hint,
  className = '',
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string; hint?: string | undefined }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-3 text-base leading-6 text-texto">
        <input
          {...input}
          id={id}
          type="checkbox"
          aria-describedby={hintId}
          className="size-5 shrink-0 accent-primaria disabled:cursor-not-allowed"
        />
        <span className={input.disabled ? 'text-texto-desabilitado' : ''}>{label}</span>
      </label>
      {hint && (
        <p id={hintId} className="pl-8 text-sm text-texto-secundario">
          {hint}
        </p>
      )}
    </div>
  );
}
