import type { Ref, SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  ref?: Ref<HTMLSelectElement>;
}

/** Native select of the design system (keeps the phone's own picker). */
export function Select({ className = '', ...rest }: SelectProps) {
  return (
    <select
      {...rest}
      className={`min-h-12 w-full rounded-xl border border-borda bg-superficie-elevada px-4 py-3 text-lg text-texto ${className}`}
    />
  );
}
