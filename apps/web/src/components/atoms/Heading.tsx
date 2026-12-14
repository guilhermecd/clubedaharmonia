import type { HTMLAttributes } from 'react';

const SIZE = {
  /** Title of a screen. */
  page: 'text-2xl font-bold sm:text-3xl',
  /** Title of a section of a screen ("Esta semana", "Alunos e PINs"). */
  section: 'text-2xl leading-[30px] font-bold',
  /** Title inside a card. */
  card: 'text-xl leading-7 font-bold',
} as const;

/** A heading: the level (h1, h2, h3) follows the page outline; the size follows its role. */
export function Heading({
  level,
  size,
  className = '',
  ...rest
}: HTMLAttributes<HTMLHeadingElement> & { level: 1 | 2 | 3; size: keyof typeof SIZE }) {
  const Tag = `h${level}` as const;
  return <Tag {...rest} className={`text-texto ${SIZE[size]} ${className}`} />;
}
