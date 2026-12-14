/**
 * Monday to Sunday as 7 dots, filled on the days played, with the count written next to them
 * (never only color).
 */
export function DayDots({ days, label, count }: { days: readonly boolean[]; label: string; count: string }) {
  return (
    <span className="flex items-center gap-2">
      <span role="img" aria-label={label} className="flex gap-1">
        {days.map((played, i) => (
          <span
            // the 7 weekdays never reorder
            key={`day-${i}`}
            className={
              played
                ? 'size-3.5 rounded-full bg-primaria'
                : 'size-3.5 rounded-full border-2 border-vazio-borda bg-transparent'
            }
          />
        ))}
      </span>
      <span aria-hidden="true" className="text-sm whitespace-nowrap text-texto-secundario">
        {count}
      </span>
    </span>
  );
}
