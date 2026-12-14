import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';

/** A button with only an icon (close, back). The label is read by screen readers. */
export function IconButton({
  icon,
  label,
  className = '',
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconName; label: string }) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      className={`flex size-toque-min shrink-0 items-center justify-center rounded-xl text-texto-secundario hover:bg-superficie ${className}`}
    >
      <Icon name={icon} />
    </button>
  );
}
