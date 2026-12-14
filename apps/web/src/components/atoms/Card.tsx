import type { HTMLAttributes } from 'react';

const PADDING = {
  normal: 'p-5 sm:p-6',
  /** For content that draws its own edges, like a list or a table. */
  none: 'overflow-hidden',
} as const;

/** Surface that groups related content: the one card style of the app. */
export function Card({
  className = '',
  padding = 'normal',
  as: Tag = 'div',
  ...rest
}: HTMLAttributes<HTMLElement> & { padding?: keyof typeof PADDING; as?: 'div' | 'section' | 'ul' | 'li' }) {
  return (
    <Tag
      {...rest}
      className={`rounded-2xl border border-borda bg-superficie-elevada ${PADDING[padding]} ${className}`}
    />
  );
}

/** Classes of the card surface, for elements that must stay a link or a button. */
export const cardSurface = 'rounded-2xl border border-borda bg-superficie-elevada';
