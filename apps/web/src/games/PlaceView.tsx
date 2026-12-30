import {
  type PrintedSign,
  diatonicDistance,
  midiOf,
  noteAtStep,
  signOfAccidental,
  otherClef,
  whiteKeyNote,
  effectivePitches,
  keyOfSymbols,
} from '@clube/theory';
import { type KeyboardView, inARow } from '@clube/games';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playNote } from '../audio/piano';
import { Button, Icon } from '../components/atoms';
import { KeyboardMinimap, PianoKeyboard, Staff, type StaffNote, useStaffWriter } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { barePlace, clefName } from '../game-text/clef-text';
import { MIDDLE_C } from '../game-text/staff-text';
import { noteName, spelledName } from '../game-text/note-name';
import { nearestStep, writeFeedback, writeQuestionText } from '../game-text/write-text';
import { referenceName } from '../game-text/keyboard-text';
import { writeSpelledFeedback } from '../game-text/pitch-text';
import { isScalePlace, scalePlaceFeedback, scalePlaceHint } from '../game-text/scale-text';
import { rowFeedback, keysigPlaceTitle } from '../game-text/keysig-text';
import {
  type IntervalPlacePrompt,
  fixedNote,
  isIntervalPlace,
  intervalPlaceFeedback,
} from '../game-text/interval-text';
import { playSound, stopSounds } from '../audio/sounds';
import { ChordPlaceView } from './ChordPlaceView';
import { type QuestionViewProps, highlightNote, resultOf } from './question-view';

/** Ponha na pauta: the student moves a note on the staff. The right note sounds after "Pronto". */
/** The words for a screen reader: where the Dó central is, on the keys or past one end. */
/** The label of the keyboard of a lit key; a black key (T9, AC44) is told by the white key before it. */
function keyboardLabel({ first, minimap }: KeyboardView, black: boolean) {
  const base = !minimap
    ? 'staff.write.keyboardLabel'
    : diatonicDistance(first, MIDDLE_C) < 0
      ? 'staff.write.keyboardLabelAbove'
      : 'staff.write.keyboardLabelBelow';
  return black ? (`${base}Black` as const) : base;
}

/** T10: the sign the note to change (or to move) already has; a number is written without one. */
function startSignOf(prompt: IntervalPlacePrompt): PrintedSign | undefined {
  if (prompt.type === 'number') return 'none';
  if (prompt.type === 'interval') return undefined;
  return signOfAccidental((prompt.type === 'change' ? prompt.to : prompt.moved).note.accidental);
}

export function PlaceView(props: QuestionViewProps<'place'>) {
  // the place of the note starts again at every question; T9 (AC45): a row of notes to write
  const { prompt } = props.question;
  if (prompt.type === 'chord') return <ChordPlaceView key={props.game.current} {...props} symbol={prompt.symbol} />;
  if (prompt.type === 'row') return <RowPlaceView key={props.game.current} {...props} />;
  return <PlaceQuestionView key={props.game.current} {...props} />;
}

function PlaceQuestionView({ question, game, paused, frame }: QuestionViewProps<'place'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { prompt } = question;
  const clef = question.clefSign ?? 'treble';
  const step = grade && 'step' in grade.answer ? grade.answer.step : undefined;
  const right = grade && step !== undefined ? nearestStep(grade.result.correctSteps ?? [step], step) : undefined;
  // T7 (P4): the sign written and the one asked for
  const sign = grade && 'sign' in grade.answer ? grade.answer.sign : undefined;
  const t10 = isIntervalPlace(prompt) ? prompt : undefined;
  // T10: a bequadro where no sign was needed is right too, and stays as it was written
  // T11: a sign of precaution is right too, so what the student wrote stays
  const keepsOwn = t10 !== undefined || (question.key !== undefined && prompt.type === 'scaleDegree');
  const rightSign = keepsOwn && grade?.result.isCorrect ? sign : (grade?.result.correctSign as PrintedSign | undefined);
  const result =
    step !== undefined && right !== undefined
      ? { step, right, ...(question.signs ? { sign, rightSign } : {}) }
      : undefined;
  const writtenAt = (at: number, sign: PrintedSign) => {
    const note = noteAtStep(at, clef);
    return { letter: note.note.letter, octave: note.octave, sign };
  };
  /**
   * The pitch of a written note, by the rule of `packages/theory` (`effectivePitches`): under the
   * question's key signature (T9, AC43 and AC44: the place is written with no sign of its own), and
   * in the same bar as the note written before (T7 P4: no sign keeps the one written at that place).
   */
  const sounding = (at: number, printed: PrintedSign | undefined) => {
    const note = noteAtStep(at, clef);
    const written = { letter: note.note.letter, octave: note.octave, sign: printed ?? ('none' as const) };
    const context =
      // T10: isolated notes, the fixed one says nothing about the other
      question.context && printed !== undefined && !t10
        ? [writtenAt(question.context.step, question.context.sign)]
        : [];
    // T11: after a bar line, the sign of the note before it is over
    const bars = question.context?.bar ? [context, [written]] : [[...context, written]];
    return effectivePitches(bars, question.key ? keyOfSymbols(question.key, clef) : []).at(-1)!;
  };
  const rightNote = right !== undefined ? sounding(right, question.signs ? rightSign : undefined) : undefined;

  /** The right note; T10: the interval, from the fixed note to the right one. */
  const playRight = () => {
    if (rightNote === undefined) return;
    if (!t10) {
      void playNote(rightNote);
      return;
    }
    const pair = inARow([midiOf(fixedNote(t10)), midiOf(rightNote)]);
    void stopSounds()
      .catch(() => undefined)
      .then(() => playSound(pair))
      .catch(() => undefined);
  };

  useEffect(() => {
    if (rightNote !== undefined) playRight();
    // the right note, once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [right, rightSign, clef, current]);

  const { staff, controls } = useStaffWriter({
    clef,
    start: question.start,
    minStep: question.minStep,
    maxStep: question.maxStep,
    reference: prompt.type === 'step' ? prompt.reference : undefined,
    disabled: game.pending !== undefined,
    keyboard: !paused,
    result,
    signs: Boolean(question.signs),
    context: question.context,
    // T8: the tonic is written; EM46 starts on the wrong note, with its sign
    contextLabel: isScalePlace(prompt)
      ? // T11: under a key signature the note before may be another degree, told by its own place
        question.key === undefined || question.context?.step === question.minStep
        ? t('scale.write.tonic')
        : t('minor.write.before')
      : t10
        ? t(t10.type === 'invert' ? 'interval.write.kept' : 'interval.write.start')
        : undefined,
    startSign: prompt.type === 'fixWritten' ? prompt.written.sign : t10 ? startSignOf(t10) : undefined,
    keySigns: question.key,
    onReady: (at, chosen) => game.answer(chosen !== undefined ? { step: at, sign: chosen } : { step: at }),
  });
  // under the question; with a keyboard or another staff there, it goes with the buttons
  let stimulus: ReactNode;
  if (prompt.type === 'key') {
    const { first, whiteKeys, lit } = prompt.keyboard;
    // a black key (T9, AC44: Fá♯ under Sol maior) is the one just after the white key below it
    const white = whiteKeyNote(lit[0]!) ?? whiteKeyNote(lit[0]! - 1)!;
    const black = whiteKeyNote(lit[0]!) === undefined;
    const keys = (
      <PianoKeyboard
        view={prompt.keyboard}
        fit
        middleC={prompt.keyboard.reference === undefined}
        dot={prompt.keyboard.reference}
        label={t(keyboardLabel(prompt.keyboard, black), {
          count: whiteKeys,
          middle: diatonicDistance(first, MIDDLE_C) + 1,
          lit: diatonicDistance(first, white) + 1,
        })}
        noteName={(n) => noteName(n.note)}
      />
    );
    // a stretch without the Dó central: a map of the keyboard tells where it is
    stimulus = prompt.keyboard.minimap ? (
      <div className="flex flex-col gap-2">
        <KeyboardMinimap first={first} whiteKeys={whiteKeys} />
        {keys}
      </div>
    ) : (
      keys
    );
  } else if (prompt.type === 'otherClef') {
    stimulus = (
      // smaller than the staff to write on
      <div className="mx-auto max-w-[250px]">
        <Staff
          notes={[{ note: prompt.reference }]}
          clef={otherClef(clef)}
          label={t('lightning.staffLabel', { clef: clefName(t, otherClef(clef)) })}
        />
      </div>
    );
  }
  // T9: a note written under a key signature, without repeating its signs
  const title = (question.key && keysigPlaceTitle(t, prompt)) || writeQuestionText(t, prompt);
  const feedback =
    grade &&
    result &&
    (t10 && rightNote
      ? intervalPlaceFeedback(t, t10, sounding(result.step, sign ?? 'none'), rightNote, resultOf(grade.result))
      : isScalePlace(prompt) && rightSign
        ? scalePlaceFeedback(
            t,
            prompt,
            // under a key signature, the name of what sounds, not only the sign written
            question.key && rightNote
              ? { letter: rightNote.note.letter, sign: signOfAccidental(rightNote.note.accidental) ?? 'none' }
              : { letter: noteAtStep(result.right, clef).note.letter, sign: rightSign },
            { step: result.step, sign: sign ?? 'none' },
            result.right,
            resultOf(grade.result),
            question.context,
          )
        : question.signs && prompt.type === 'spelled' && rightSign
          ? writeSpelledFeedback(
              t,
              { letter: prompt.letter, sign: prompt.sign },
              { step: result.step, sign: sign ?? 'none' },
              { step: result.right, sign: rightSign },
              resultOf(grade.result),
              midiOf(sounding(result.step, sign)) === midiOf(sounding(result.right, rightSign)),
            )
          : writeFeedback(t, question, result, resultOf(grade.result)));

  return (
    <RoundTemplate
      {...frame}
      question={prompt.type === 'note' ? highlightNote(title, prompt.letter) : title}
      questionHint={
        t10 && !grade
          ? t(t10.type === 'invert' ? 'interval.hints.kept' : 'interval.hints.fixed')
          : isScalePlace(prompt) && !grade
            ? scalePlaceHint(t, prompt)
            : prompt.type === 'key' && !grade
              ? prompt.keyboard.reference !== undefined
                ? t('keyboard.dotIs', { reference: referenceName(t, prompt.keyboard.reference) })
                : t(prompt.keyboard.minimap ? 'staff.write.keyHintMap' : 'staff.write.keyHint')
              : undefined
      }
      stimulus={stimulus ?? staff}
      tight={Boolean(grade)}
      answers={
        <>
          {stimulus && staff}
          {controls}
        </>
      }
      answersHint={grade ? undefined : t(question.signs ? 'pitch.write.hint' : 'staff.write.shortcuts')}
      feedback={
        feedback &&
        grade &&
        result && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedback.title}
            line={feedback.line}
            onListen={() => (t10 ? playRight() : void playNote(rightNote ?? noteAtStep(result.right, clef)))}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/**
 * T9 (AC45) · "Escreva Ré, Mi, Fá♯ em ordem, sem repetir os sinais da armadura": the first note is
 * written (never counted); each name after it is moved to its place with ↑ and ↓ and put with
 * "Pôr a nota"; "Desfazer" takes the last one back, and "Pronto" sends the places in order. Only
 * places are written: the key signature gives the signs.
 */
function RowPlaceView({ question, game, paused, frame }: QuestionViewProps<'place'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const prompt = question.prompt as Extract<typeof question.prompt, { type: 'row' }>;
  const clef = question.clefSign ?? 'treble';
  const [placed, setPlaced] = useState<number[]>([]);
  const [step, setStep] = useState(question.start);
  const open = !grade && game.pending === undefined && !paused;
  // the names start with the note already written (the first one), never placed by the student
  const given = question.context ? 1 : 0;
  const toPlace = prompt.names.length - given;
  const done = placed.length >= toPlace;
  const sent = grade && 'steps' in grade.answer ? grade.answer.steps : undefined;
  const right = grade?.result.correctSteps;
  const move = (by: 1 | -1) => {
    if (!open || done) return;
    setStep((now) => Math.min(question.maxStep, Math.max(question.minStep, now + by)));
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        move(event.key === 'ArrowUp' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const notes: StaffNote[] = [];
  if (question.context) notes.push({ note: noteAtStep(question.context.step, clef), label: '1' });
  const written = sent ?? placed;
  written.forEach((at, i) =>
    notes.push({
      note: noteAtStep(at, clef),
      label: String(i + given + 1),
      ...(right ? { tone: right[i] === at ? ('correct' as const) : ('tapped' as const) } : {}),
    }),
  );
  if (!grade && !done)
    notes.push({ note: noteAtStep(step, clef), tone: 'moving', label: String(placed.length + given + 1) });
  const names = prompt.names.map(spelledName);
  const result = grade ? resultOf(grade.result) : undefined;
  const rightCount = right && sent ? right.filter((s, i) => sent[i] === s).length : 0;
  const feedback = result && rowFeedback(t, result, rightCount, toPlace);
  const arrow = (by: 1 | -1) => (
    <button
      type="button"
      aria-label={t(by === 1 ? 'staff.write.up' : 'staff.write.down')}
      disabled={!open || done || (by === 1 ? step >= question.maxStep : step <= question.minStep)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => move(by)}
      className="flex h-16 min-w-16 flex-1 items-center justify-center rounded-xl border-2 border-primaria bg-fundo text-primaria transition-transform enabled:active:scale-[0.97] disabled:opacity-40"
    >
      <Icon name={by === 1 ? 'arrow-up' : 'arrow-down'} size={32} />
    </button>
  );
  return (
    <RoundTemplate
      {...frame}
      question={keysigPlaceTitle(t, prompt) ?? ''}
      questionHint={grade ? undefined : t('keysig.place.rowHint')}
      stimulus={
        <>
          <Staff
            notes={notes}
            clef={clef}
            keySigns={question.key}
            label={t('staff.write.staffLabel', { clef: clefName(t, clef) })}
          />
          <p aria-live="polite" className="sr-only">
            {!grade && !done ? barePlace(t, noteAtStep(step, clef), clef) : ''}
          </p>
        </>
      }
      tight={Boolean(grade)}
      answers={
        !grade && (
          <div className="flex flex-col gap-3">
            <p className="text-lg leading-7 font-bold">
              {done ? names.join(', ') : t('keysig.place.next', { name: names[placed.length + given] ?? '' })}
            </p>
            <div className="flex gap-3">
              {arrow(1)}
              {arrow(-1)}
              <Button
                variant="secondary"
                className="min-h-16 flex-[2]"
                disabled={!open || done}
                onClick={() => setPlaced((now) => [...now, step])}
              >
                {t('keysig.place.put')}
              </Button>
            </div>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="min-h-14 flex-1"
                disabled={!open || placed.length === 0}
                onClick={() => {
                  setStep(placed.at(-1)!);
                  setPlaced((now) => now.slice(0, -1));
                }}
              >
                {t('keysig.write.undo')}
              </Button>
              <Button
                className="min-h-14 flex-[2]"
                disabled={!open || !done}
                onClick={() => game.answer({ steps: placed })}
              >
                {t('staff.write.ready')}
              </Button>
            </div>
          </div>
        )
      }
      feedback={
        feedback &&
        result && (
          <Feedback key={current} result={result} title={feedback.title} line={feedback.line} onContinue={game.next} />
        )
      }
    />
  );
}
