import { Link, type LinkProps } from 'react-router';
import { type ButtonVariant, buttonColors } from './Button';

/** A link that looks like a button: it goes to another screen. */
export function ButtonLink({
  variant = 'secondary',
  className = '',
  ...rest
}: LinkProps & { variant?: ButtonVariant }) {
  return (
    <Link
      {...rest}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-bold transition-colors ${buttonColors(variant)} ${className}`}
    />
  );
}
