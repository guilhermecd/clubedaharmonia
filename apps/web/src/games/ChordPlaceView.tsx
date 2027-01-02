import { type ChordSymbol, blockSound, writtenNotesRight } from '@clube/games';
import { type PitchedNote, type PrintedSign, midiOf, noteAtStep } from '@clube/theory';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound } from '../audio/sounds';
import { Button } from '../components/atoms';
import { SignButtons, Staff, type StaffNote, StepButton } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { chordPlaceFeedback, chordPlaceTitle } from '../game-text/chord-text';
import { barePlace, clefName } from '../game-text/clef-text';
import { type QuestionViewProps, resultOf } from './question-view';

/** A note being written: no place and no sign until the student gives them. */
interface Draft {
  readonly step?: number;
  readonly sign?: PrintedSign;
}
const EMPTY: readonly Draft[] = [{}, {}];
const ACCIDENTAL = { none: 0, natural: 0, sharp: 1, flat: -1 } as const;

/**
 * Ponha na pauta of a chord: the root is written; the two other notes go over it, on the same column.
 * A note is chosen (1 or 2), moved with ↑ and ↓ and given its sign. Neither is on the staff before its
 * first move, "Desfazer" takes back the last change, and which one is written first never matters.
 */
export function ChordPlaceView({
  question,
  game,
  paused,
  frame,
  symbol,
}: QuestionViewProps<'place'> & { symbol: ChordSymbol }) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const clef = question.clefSign ?? 'treble';
  const [history, setHistory] = useState<readonly (readonly Draft[])[]>([EMPTY]);
  const [chosen, setChosen] = useState(0);
  const drafts = history.at(-1)!;
  const open = !grade && game.pending === undefined && !paused;
  const change = (draft: Draft) => {
    if (open) setHistory([...history, drafts.map((d, i) => (i === chosen ? { ...d, ...draft } : d))]);
  };
  const { step, sign } = drafts[chosen]!;
  const other = drafts[1 - chosen]!.step;
  /** The place a move goes to: past the other note, never on it; undefined at the end of the staff. */
  const placeAfter = (by: 1 | -1): number | undefined => {
    let next = step === undefined ? question.minStep : step + by;
    if (next === other) next += step === undefined ? 1 : by;
    return next < question.minStep || next > question.maxStep ? undefined : next;
  };
  const move = (by: 1 | -1) => {
    const next = placeAfter(by);
    if (next !== undefined) change({ step: next });
  };
  const written = drafts.flatMap((d) => (d.step !== undefined && d.sign ? [{ step: d.step, sign: d.sign }] : []));
  const ready = open && written.length === drafts.length;
  const send = () => {
    if (ready) game.answer({ notes: written });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        move(event.key === 'ArrowUp' ? 1 : -1);
      } else if (event.key === 'Enter' && ready && !event.repeat) {
        // a button with the focus answers to Enter by itself
        if ((event.target as Element).closest('button, a')) return;
        event.preventDefault();
        send();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const root = question.context!;
  const staffNote = (n: { step: number; sign: PrintedSign }): StaffNote => ({
    note: noteAtStep(n.step, clef),
    sign: n.sign,
  });
  const right = grade?.result.correctNotes as readonly { step: number; sign: PrintedSign }[] | undefined;
  const sent = grade && 'notes' in grade.answer ? grade.answer.notes : undefined;
  const result = grade ? resultOf(grade.result) : undefined;

  // the chord written right sounds after the answer, each note with its own sign
  const keys = right && [root, ...right].map((n) => soundingKey(noteAtStep(n.step, clef), n.sign)).join(',');
  const playRight = useCallback(() => {
    if (!keys) return;
    void playSound(blockSound(keys.split(',').map(Number))).catch(() => undefined);
  }, [keys]);
  useEffect(() => playRight(), [playRight, current]);

  const label = t('staff.write.staffLabel', { clef: clefName(t, clef) });
  const rootNote = staffNote(root);
  const isRight = (n: { step: number; sign: PrintedSign }) =>
    right !== undefined &&
    writtenNotesRight({ ...question, targets: right.map((r) => r.step), targetSigns: right.map((r) => r.sign) }, [n]) >
      0;
  const staff =
    sent && right ? (
      <div className={result === 'correct' ? '' : 'grid grid-cols-2 gap-3'}>
        {result !== 'correct' && (
          <Written caption={t('staff.write.mine')}>
            <Staff
              together
              tall
              signsBetween={question}
              clef={clef}
              label={label}
              notes={[
                rootNote,
                ...sent.map((n) => ({ ...staffNote(n), tone: isRight(n) ? 'correct' : 'tapped' }) as const),
              ]}
            />
          </Written>
        )}
        <Written caption={result === 'correct' ? undefined : t('staff.write.right')}>
          <Staff
            together
            tall
            signsBetween={question}
            clef={clef}
            label={label}
            notes={[
              rootNote,
              ...(result === 'correct' ? sent : right).map((n) => ({ ...staffNote(n), tone: 'correct' as const })),
            ]}
          />
        </Written>
      </div>
    ) : (
      <>
        <Staff
          together
          tall
          signsBetween={question}
          clef={clef}
          label={label}
          notes={[
            rootNote,
            ...drafts.flatMap((d, i) =>
              d.step === undefined
                ? []
                : [
                    {
                      ...staffNote({ step: d.step, sign: d.sign ?? 'none' }),
                      tone: i === chosen ? 'moving' : 'plain',
                    } as const,
                  ],
            ),
          ]}
        />
        <p aria-live="polite" className="sr-only">
          {step === undefined ? '' : barePlace(t, noteAtStep(step, clef), clef)}
        </p>
      </>
    );
  const feedback = result && chordPlaceFeedback(t, symbol, result);
  return (
    <RoundTemplate
      {...frame}
      beside
      question={chordPlaceTitle(t, symbol)}
      questionHint={grade ? undefined : t('chord.write.hint')}
      stimulus={staff}
      tight
      answers={
        !grade && (
          <div className="flex flex-col gap-3">
            <div role="group" aria-label={t('chord.write.notes')} className="grid grid-cols-3 gap-2">
              {drafts.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={chosen === i}
                  disabled={!open}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setChosen(i)}
                  className={`min-h-12 rounded-xl border-2 px-1 text-lg leading-6 font-extrabold text-texto disabled:opacity-40 ${
                    chosen === i
                      ? 'border-primaria bg-item-ativo ring-4 ring-primaria ring-inset'
                      : 'border-borda bg-fundo'
                  }`}
                >
                  {t('chord.write.note', { number: i + 1 })}
                </button>
              ))}
              <button
                type="button"
                disabled={!open || history.length === 1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setHistory(history.slice(0, -1))}
                className="min-h-12 rounded-xl border-2 border-borda bg-fundo px-1 text-lg leading-6 font-bold text-texto disabled:opacity-40"
              >
                {t('keysig.write.undo')}
              </button>
            </div>
            <SignButtons value={sign} disabled={!open} onChoose={(s) => change({ sign: s })} />
            <div className="flex gap-3">
              {([1, -1] as const).map((by) => (
                <StepButton key={by} by={by} disabled={!open || placeAfter(by) === undefined} onMove={() => move(by)} />
              ))}
              <Button onClick={send} disabled={!ready} className="min-h-16 flex-[2]">
                {t('staff.write.ready')}
              </Button>
            </div>
          </div>
        )
      }
      answersHint={grade ? undefined : t('pitch.write.hint')}
      feedback={
        feedback && (
          <Feedback
            key={current}
            result={result}
            title={feedback.title}
            line={feedback.line}
            onListen={playRight}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

const soundingKey = (place: PitchedNote, sign: PrintedSign): number => midiOf(place) + ACCIDENTAL[sign];

/** A staff with what it is under it: the color never says it alone. */
function Written({ caption, children }: { caption: string | undefined; children: React.ReactNode }) {
  if (!caption) return children;
  return (
    <figure className="flex min-w-0 flex-col items-center gap-1">
      <div className="w-full">{children}</div>
      <figcaption className="text-lg leading-6 font-bold">{caption}</figcaption>
    </figure>
  );
}
