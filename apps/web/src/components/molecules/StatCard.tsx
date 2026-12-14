/** A number of the class, with its label: "Estudaram nesta semana · 12 de 15". */
export function StatCard({ label, value, unit }: { label: string; value: string; unit?: string | undefined }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-borda bg-superficie-elevada px-6 py-5">
      <span className="text-sm leading-5 font-semibold text-texto-secundario">{label}</span>
      <span className="text-3xl leading-9 font-extrabold text-texto">
        {value}
        {unit && <span className="ml-1.5 text-lg font-semibold text-texto-secundario">{unit}</span>}
      </span>
    </div>
  );
}
