import type { Clef, PitchedNote } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { clefName, placeInClef } from '../../game-text/clef-text';
import { Staff } from './Staff';

/** Nota 1 and Nota 2 side by side, each on its own clef. `sounding`: the one in front now. */
export function TwoStaves({
  notes,
  sounding,
}: {
  notes: readonly { note: PitchedNote; clef: Clef }[];
  sounding?: number | undefined;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-3 rounded-2xl bg-superficie px-3 py-2 text-pauta md:rounded-3xl md:px-6 md:py-4">
      {notes.map(({ note, clef }, i) => (
        <div key={i} className="flex min-w-0 flex-col items-center">
          <Staff
            option
            oneNote
            tall
            clef={clef}
            notes={[{ note, tone: sounding === undefined || sounding === i ? 'plain' : 'faded' }]}
            label={t('staff.sameNote.noteLabel', {
              number: i + 1,
              place: placeInClef(t, note, clef),
              clef: clefName(t, clef),
            })}
          />
          <span aria-hidden="true" className="text-lg font-bold text-texto">
            {t('staff.sameNote.note', { number: i + 1 })}
          </span>
        </div>
      ))}
    </div>
  );
}
