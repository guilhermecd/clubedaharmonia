import { midiOf, parsePitchedNote, samePitchedNote } from '@clube/theory';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clefName } from '../../game-text/clef-text';
import { letterName } from '../../game-text/keyboard-text';
import { Icon } from '../atoms';
import { PianoKeyboard, Staff } from '../molecules';
import { useCardSound } from './useCardSound';

const notes = (names: string) => names.split(' ').map(parsePitchedNote);

/** Notes each card of T4 plays, in order. */
const PLAYED: Readonly<Record<string, ReturnType<typeof notes>>> = {
  'T4.1': notes('F3'),
  // from the Fá up, then from the Fá down
  'T4.2': notes('F3 G3 A3 F3 E3 D3 C3'),
  'T4.3': notes('F5 G5 A5 B5 C6'),
  'T4.4': notes('C4'),
  // the 3rd line on each clef
  'T4.5': notes('B4 D3'),
  'T4.6': notes('G4'),
  'T4.7': notes('D3'),
  // from the Dó central, the reference: neighbours only, inside A3–E4, where both clefs can be read
  'T4.8': notes('C4 D4 E4 D4'),
};
/** The way of the note on the card of T4.6, one place at a time. */
const CLIMB = notes('E4 F4 G4');
const CLIMB_MS = 800;
/** The notes drawn, when they are not the ones played in the same order. */
const DRAWN: typeof PLAYED = { 'T4.2': notes('C3 D3 E3 F3 G3 A3') };
/** The Sol of the treble clef, next to the Fá of the bass clef. */
const TREBLE_NOTE = [{ note: parsePitchedNote('G4') }];
/** T4.7: the bass clef keyboard, with the Dó central on it. */
const TWO_OCTAVES = { first: parsePitchedNote('F2'), whiteKeys: 15, labels: false };
/** Seconds between the notes of the cards with a run of them. */
const RUN_STEP = 0.6;

/** T4.6: a note goes up to the Sol with ↑, and then "Pronto". With less motion, it is already there. */
function WritingExample() {
  const { t } = useTranslation();
  const last = CLIMB.length - 1;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const [at, setAt] = useState(still ? last : 0);
  const done = at === last;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => setAt(at + 1), CLIMB_MS);
    return () => window.clearTimeout(timer);
  }, [at, done]);
  const pressed = 'bg-primaria text-texto-sobre-primaria';
  const resting = 'border-2 border-primaria text-primaria';
  return (
    <>
      <Staff notes={[{ note: CLIMB[at]!, tone: done ? 'correct' : 'moving' }]} label={t('staff.card.writing')} />
      <div aria-hidden="true" className="flex justify-center gap-3">
        <span className={`flex h-12 w-16 items-center justify-center rounded-xl ${done ? resting : pressed}`}>
          <Icon name="arrow-up" />
        </span>
        <span className={`flex h-12 items-center rounded-xl px-6 text-lg font-bold ${done ? pressed : resting}`}>
          {t('staff.write.ready')}
        </span>
      </div>
    </>
  );
}

/**
 * The pictures of the example cards of T4: the treble clef, already known, and the bass clef
 * drawing itself on the Fá line; the notes counted from the Fá; the ledger lines appearing;
 * the Dó central on the two clefs; the same line on both, with its two names; a note being written; the note and its key, left of the Dó central; the same melody, from the Dó central, on both clefs. The notes light up as they sound.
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
  if (substage === 'T4.5') {
    return (
      <>
        {(['treble', 'bass'] as const).map((clef, i) => {
          const name = letterName(played[i]!.note.letter);
          return (
            <Staff
              key={clef}
              notes={[{ note: played[i]!, label: name, tone: sounding === i ? 'lit' : undefined }]}
              clef={clef}
              litLine={3}
              label={t('staff.card.bothClefs', { clef: clefName(t, clef), note: name })}
            />
          );
        })}
        {button}
      </>
    );
  }
  if (substage === 'T4.6') {
    return (
      <>
        <WritingExample />
        {button}
      </>
    );
  }
  if (substage === 'T4.8') {
    return (
      <>
        {(['treble', 'bass'] as const).map((clef) => (
          <Staff key={clef} notes={shown} clef={clef} label={t('staff.card.sameMelody', { clef: clefName(t, clef) })} />
        ))}
        {button}
      </>
    );
  }
  if (substage === 'T4.7') {
    return (
      <>
        <Staff notes={shown} clef="bass" label={t('staff.card.readAndTouch')} />
        <PianoKeyboard
          view={{ ...TWO_OCTAVES, lit: played.map(midiOf) }}
          fit
          short
          middleC
          label={t('staff.card.leftOfMiddleC')}
          noteName={(n) => letterName(n.note.letter)}
        />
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
