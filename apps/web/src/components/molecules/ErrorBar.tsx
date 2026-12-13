/** One note the class misses: its name, the error rate written out, and a blue bar. */
export function ErrorBar({ label, percent, text }: { label: string; percent: number; text: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3 text-base leading-6">
        <span className="font-semibold text-texto">{label}</span>
        <span className="font-extrabold whitespace-nowrap text-texto">{text}</span>
      </div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-borda">
        <div className="h-2 rounded-full bg-primaria" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
