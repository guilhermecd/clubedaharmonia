import type { LabelHTMLAttributes } from 'react';

/** Field label of the design system. */
export function Label({ className = '', ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...rest} className={`text-base font-semibold text-texto ${className}`} />;
}
