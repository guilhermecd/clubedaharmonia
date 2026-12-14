/** A thick bar filled from the left: how much of a stage or of the trail is done. */
export function ProgressBar({ value, label }: { /** From 0 to 1. */ value: number; label: string }) {
  const percent = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-3 overflow-hidden rounded-full bg-borda"
    >
      <div className="h-full rounded-full bg-primaria" style={{ width: `${percent}%` }} />
    </div>
  );
}
