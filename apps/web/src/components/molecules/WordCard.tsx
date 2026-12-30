import type { ReactNode } from 'react';

/** A card with one big line of words: two names, a class, a symbol. The label says it to screen readers. */
export function WordCard({ children, label, note }: { children: ReactNode; label: string; note?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="flex flex-col items-center gap-1 rounded-2xl bg-superficie px-4 py-4 text-center text-3xl leading-9 font-extrabold md:rounded-3xl"
    >
      <span>{children}</span>
      {note && <span className="text-lg leading-7 font-bold">{note}</span>}
    </div>
  );
}
