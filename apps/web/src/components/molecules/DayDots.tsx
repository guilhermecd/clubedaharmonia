/**
 * Monday to Sunday as 7 dots, filled on the days played, with the count written next to them
 * (never only color). `student`: the start screen's size (text of 16px, larger dots, the
 * initial of each day under its dot); the default is the teacher's panel.
 */
export function DayDots({
  days,
  label,
  count,
  initials,
}: {
  days: readonly boolean[];
  label: string;
  count: string;
  /** The initials of the days, Monday first: the student's version. */
  initials?: readonly string[];
}) {
  if (initials) {
    return (
      <div className="flex flex-col gap-2">
        <p aria-hidden="true" className="text-base leading-6 font-bold">
          {count}
        </p>
        <span role="img" aria-label={label} className="flex gap-2">
          {days.map((played, i) => (
            // the 7 weekdays never reorder
            <span key={`day-${i}`} className="flex w-7 flex-col items-center gap-1">
              <span
                className={
                  played
                    ? 'size-5 rounded-full bg-primaria'
                    : 'size-5 rounded-full border-2 border-vazio-borda bg-transparent'
                }
              />
              <span aria-hidden="true" className="text-base leading-6 text-texto-secundario">
                {initials[i]}
              </span>
            </span>
          ))}
        </span>
      </div>
    );
  }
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
