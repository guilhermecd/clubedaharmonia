import type { InputHTMLAttributes, Ref } from 'react';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** Text field of the design system. */
export function TextInput({ invalid = false, className = '', ...rest }: TextInputProps) {
  return (
    <input
      {...rest}
      aria-invalid={invalid || undefined}
      className={[
        'min-h-12 w-full rounded-xl border bg-superficie-elevada px-4 py-3 text-lg text-texto placeholder:text-texto-desabilitado',
        invalid ? 'border-erro' : 'border-borda',
        className,
      ].join(' ')}
    />
  );
}
