import type { ButtonHTMLAttributes, Ref } from 'react';

type Variant = 'primary' | 'accent' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primaria text-texto-sobre-primaria hover:bg-primaria-hover',
  // orange button: the text is blue (brand rule: never small white/orange text)
  accent: 'bg-destaque text-texto-sobre-destaque hover:bg-destaque-hover',
  ghost: 'bg-transparent text-link underline-offset-4 hover:underline',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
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
        'min-h-12 rounded-xl px-6 py-3 text-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
