import type { ButtonHTMLAttributes, Ref } from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primaria text-texto-sobre-primaria hover:bg-primaria-hover',
  // orange button: the text is blue (brand rule: never small white/orange text)
  accent: 'bg-destaque text-texto-sobre-destaque hover:bg-destaque-hover',
  // second action next to the orange one: outline only (one filled button per screen)
  secondary: 'border-2 border-primaria bg-fundo text-primaria hover:bg-superficie',
  ghost: 'bg-transparent text-link underline-offset-4 hover:underline',
};

/** Colors of a button, for the link that looks like one (ButtonLink). */
export const buttonColors = (variant: ButtonVariant) => VARIANTS[variant];

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Shows the button as busy and blocks new clicks. */
  loading?: boolean;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Button of the design system. */
export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        // hover only applies with a mouse (Tailwind 4 wraps it in @media (hover: hover)); touch gets a small press
        'min-h-12 rounded-xl px-6 py-3 text-lg font-bold transition-[color,background-color,transform] enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
