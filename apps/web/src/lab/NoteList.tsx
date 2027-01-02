export interface ListedNote {
  /** What it is in the whole: the number of an interval, a degree of a chord. */
  number: string;
  name: string;
  /** The name for a screen reader, when it is not read well as it is written. */
  spoken: string;
  role: string;
  sounding: boolean;
}

/** The notes of something built, one a line, with what each one does in it. */
export function NoteList({ notes }: { notes: readonly ListedNote[] }) {
  return (
    <ul className="flex min-w-0 flex-col gap-1">
      {notes.map(({ number, name, spoken, role, sounding }, i) => (
        <li key={i} className="flex min-h-8 flex-wrap items-center gap-x-2 text-base">
          <span
            data-sounding={sounding || undefined}
            className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1 font-extrabold ${
              sounding ? 'bg-destaque text-texto-sobre-destaque' : 'bg-item-ativo text-texto'
            }`}
          >
            {number}
          </span>
          <span aria-hidden="true" className="text-xl font-extrabold text-texto">
            {name}
          </span>
          <span className="sr-only">{spoken}</span>
          <span className="font-semibold text-texto-secundario">{role}</span>
        </li>
      ))}
    </ul>
  );
}
