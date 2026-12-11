import type { LabelHTMLAttributes } from 'react';

/** Field label of the design system. */
export function Label({ className = '', ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  // generic atom: the caller always passes htmlFor (see FormField, SelectField)
  // eslint-disable-next-line jsx-a11y/label-has-associated-control
  return <label {...rest} className={`text-base font-semibold text-texto ${className}`} />;
}
