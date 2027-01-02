import { type Note, LETTERS, sameNote } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { OptionButton } from '../components/atoms';
import { labNoteName, spokenNoteName } from '../game-text/lab-text';
import { PICKED_SIGNS } from './pick-note';

const SIGN_KEY = { 1: 'sharp', 0: 'natural', [-1]: 'flat' } as const;

/** Chooses a note: its name in one row, its sign in another. */
export function NotePicker({
  label,
  value,
  onLetter,
  onNote,
  look,
}: {
  label: string;
  value: Note;
  /** A name was tapped; the sign that goes with it is the caller's to choose. */
  onLetter: (letter: Note['letter']) => void;
  onNote: (note: Note) => void;
  /** How the button of a sign shows: `muted` still answers a tap, and then needs a name of its own; `off` does not. */
  look: (note: Note) => 'plain' | 'off' | { muted: string };
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label={label} className="grid grid-cols-7 gap-1.5">
        {LETTERS.map((letter) => (
          <OptionButton key={letter} selected={letter === value.letter} onClick={() => onLetter(letter)}>
            {labNoteName({ letter, accidental: 0 })}
          </OptionButton>
        ))}
      </div>
      <div role="group" aria-label={t('lab.sign.label')} className="grid grid-cols-3 gap-1.5">
        {PICKED_SIGNS.map((accidental) => {
          const note: Note = { letter: value.letter, accidental };
          const shown = look(note);
          return (
            <OptionButton
              key={accidental}
              selected={sameNote(note, value)}
              disabled={shown === 'off'}
              {...(typeof shown === 'object' ? { muted: true, label: shown.muted } : {})}
              {...(shown === 'off' ? { label: t('lab.intervals.unavailable', { name: spokenNoteName(t, note) }) } : {})}
              onClick={() => onNote(note)}
            >
              {t(`lab.sign.${SIGN_KEY[accidental]}`)}
            </OptionButton>
          );
        })}
      </div>
    </div>
  );
}
