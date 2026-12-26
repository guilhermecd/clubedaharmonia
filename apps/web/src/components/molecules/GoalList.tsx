import { useId } from 'react';

/**
 * What the student trains: a title ("Nesta etapa você vai treinar:") and the goals, as a real list,
 * each with a neutral dot (never the green ✓ of a right answer: it is a plan, not a result). `boxed`
 * puts it on the surface colour, fixed on the screen, with nothing to close.
 */
export function GoalList({
  title,
  items,
  boxed = false,
  className = '',
}: {
  title: string;
  items: readonly string[];
  boxed?: boolean;
  className?: string;
}) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <div className={`flex flex-col gap-2 ${boxed ? 'rounded-2xl bg-superficie px-5 py-4' : ''} ${className}`}>
      <p id={id} className="text-lg leading-7 font-bold text-texto">
        {title}
      </p>
      <ul aria-labelledby={id} className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-lg leading-7 text-texto">
            <span aria-hidden="true" className="mt-[11px] size-2 shrink-0 rounded-full bg-texto-secundario" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
