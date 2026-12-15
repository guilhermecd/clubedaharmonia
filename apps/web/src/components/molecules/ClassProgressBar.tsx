import { useTranslation } from 'react-i18next';

export interface ClassCounts {
  doneCount: number;
  inProgressCount: number;
  notStartedCount: number;
}

/** How far the class is: green for who finished, amber for who is playing. The numbers are in its name. */
export function ClassProgressBar({ counts }: { counts: ClassCounts }) {
  const { t } = useTranslation();
  const { doneCount, inProgressCount, notStartedCount } = counts;
  const width = (n: number) => ({
    width: `${(100 * n) / Math.max(1, doneCount + inProgressCount + notStartedCount)}%`,
  });
  return (
    <div
      role="img"
      aria-label={t('teaching.trail.progress', {
        done: doneCount,
        inProgress: inProgressCount,
        notStarted: notStartedCount,
      })}
      className="flex h-3 w-full min-w-16 min-[1280px]:min-w-48 overflow-hidden rounded-full bg-borda"
    >
      <span className="bg-acerto" style={width(doneCount)} />
      <span className="bg-parcial" style={width(inProgressCount)} />
    </div>
  );
}
