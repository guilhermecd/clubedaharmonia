import type { HTMLAttributes } from 'react';

/** Surface that groups related content. */
export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`rounded-2xl border border-borda bg-superficie-elevada p-5 sm:p-6 ${className}`} />;
}
