import { Link, type LinkProps } from 'react-router';

/** Link between screens, styled as text. */
export function TextLink({ className = '', ...rest }: LinkProps) {
  return <Link {...rest} className={`font-semibold text-link underline underline-offset-4 ${className}`} />;
}
