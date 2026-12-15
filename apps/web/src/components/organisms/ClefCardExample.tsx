import { parsePitchedNote, samePitchedNote } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { Staff } from '../molecules';
import { useCardSound } from './useCardSound';

const notes = (names: string) => names.split(' ').map(parsePitchedNote);

/** Notes each card of T4 plays, in order. */
const PLAYED: Readonly<Record<string, ReturnType<typeof notes>>> = {
  'T4.1': notes('F3'),
  // from the Fá up, then from the Fá down
  'T4.2': notes('F3 G3 A3 F3 E3 D3 C3'),
  'T4.3': notes('F5 G5 A5 B5 C6'),
  'T4.4': notes('C4'),
};
/** The notes drawn, when they are not the ones played in the same order. */
const DRAWN: typeof PLAYED = { 'T4.2': notes('C3 D3 E3 F3 G3 A3') };
/** The Sol of the treble clef, next to the Fá of the bass clef. */
const TREBLE_NOTE = [{ note: parsePitchedNote('G4') }];
/** Seconds between the notes of the cards with a run of them. */
const RUN_STEP = 0.6;

/**
 * The pictures of the example cards of T4: the treble clef, already known, and the bass clef
 * drawing itself on the Fá line; the notes counted from the Fá; the ledger lines appearing;
 * the Dó central on the two clefs. The notes light up as they sound.
 */
export function ClefCardExample({ substage }: { substage: string }) {
  const { t } = useTranslation();
  const played = PLAYED[substage];
  const { sounding, button } = useCardSound(played, (played?.length ?? 0) > 1 ? RUN_STEP : undefined);
  if (!played) return null;
  const now = sounding === undefined ? undefined : played[sounding];
  const shown = (DRAWN[substage] ?? played).map((note) => ({
    note,
    tone: now && samePitchedNote(now, note) ? ('lit' as const) : undefined,
  }));

  if (substage === 'T4.1') {
    return (
      <>
        <Staff notes={TREBLE_NOTE} litLine={2} label={t('staff.card.clef')} />
        <div className="relative">
          <div aria-hidden="true">
            <Staff notes={[]} clef={null} litLine={4} label="" />
          </div>
          <div className="absolute inset-0 animate-draw">
            <Staff notes={shown} clef="bass" litLine={4} label={t('staff.card.bassClef')} />
          </div>
        </div>
        {button}
      </>
    );
  }
  if (substage === 'T4.4') {
    return (
      <>
        <Staff notes={shown} label={t('staff.card.middleC')} />
        <Staff notes={shown} clef="bass" label={t('staff.card.middleCAbove')} />
        {button}
      </>
    );
  }
  const bass = substage === 'T4.2';
  return (
    <>
      <Staff
        notes={shown}
        clef={bass ? 'bass' : 'treble'}
        label={t(bass ? 'staff.card.fromFa' : 'staff.card.ledgers')}
      />
      {button}
    </>
  );
}
