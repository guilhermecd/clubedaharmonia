import type { PitchOption, PitchVisual } from '@clube/games';
import { pairNotes } from '@clube/games';
import { pitchedNote } from '@clube/theory';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnswerGrid, MeterScoreView, PianoKeyboard, Staff, StepsDiagram } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { noteName } from '../game-text/note-name';
import {
  claimWords,
  pairText,
  pitchFeedbackLine,
  pitchName,
  pitchOptionText,
  pitchQuestionText,
  stepText,
  visualLabel,
} from '../game-text/pitch-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/** Options drawn inside their buttons (keyboards, cards); words, names and pairs are written. */
const DRAWN = new Set<PitchOption['kind']>(['keys', 'card']);

/**
 * T7 · Relâmpago and Ache o erro about tones, semitones, signs and spellings: a keyboard with keys
 * lit, two names, notes on a staff, whole bars or a path, and 2 or 4 answers. Every option is drawn
 * the same way, so none stands out (the color of a key is never the answer: the lit keys are all
 * orange). Nothing sounds before the answer: the question is about the writing or the keys.
 */
export function PitchView({ question, game, paused, frame }: QuestionViewProps<'pitch'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const text = pitchQuestionText(t, question);
  const words = question.options.map((o, i) => pitchOptionText(t, o, i));
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightIndex = grade?.result.correctIndex;
  const drawn = question.options.some((o) => DRAWN.has(o.kind));
  const count = question.options.length;
  // cards with a stretch of bars or a path, and long rows of names or steps (T8), need the whole width
  const wide = question.options.some(
    (o) =>
      (o.kind === 'card' && (o.visual.type === 'measure' || o.visual.type === 'path')) ||
      ((o.kind === 'run' || o.kind === 'steps') && rowLength(o) > 4) ||
      o.kind === 'semitones',
  );
  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={question.visual && <Drawing visual={question.visual} />}
      tight={Boolean(grade) && drawn}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={words}
            correctIndex={rightIndex}
            chosenIndex={chosenIndex}
            pendingIndex={pendingIndex}
            onChoose={(index) => game.answer({ optionIndex: index })}
            keyboard={!paused}
            columns={wide ? 1 : 2}
            compact={!drawn && words.some((w) => w.length > 10)}
            plain={drawn}
            cornerMark={drawn}
            renderOption={drawn ? (i) => <DrawnOption option={question.options[i]!} index={i} /> : undefined}
          />
        </>
      }
      answersHint={shortcutsHint(t, count)}
      feedback={
        grade &&
        rightIndex !== undefined && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={t(grade.result.isCorrect ? 'pitch.feedback.correct' : 'pitch.feedback.wrong')}
            line={pitchFeedbackLine(t, question, rightIndex)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** How many names or steps a T8 option has in a row. */
const rowLength = (o: Extract<PitchOption, { kind: 'run' | 'steps' }>) => (o.kind === 'run' ? o.notes : o.steps).length;

/** A drawn option: a keyboard or a card, with its number (and what the card says). */
function DrawnOption({ option, index }: { option: PitchOption; index: number }): ReactNode {
  const { t } = useTranslation();
  return (
    <span className="flex w-full flex-col items-center gap-1 py-1" aria-hidden="true">
      {option.kind === 'keys' && (
        <Drawing
          visual={{ type: 'keys', keyboard: option.keyboard, ...(option.names ? { names: option.names } : {}) }}
          way={
            option.from !== undefined
              ? { from: option.from, to: option.keyboard.lit.find((k) => k !== option.from) ?? option.from }
              : undefined
          }
          small
        />
      )}
      {option.kind === 'card' && <Drawing visual={option.visual} small />}
      {option.kind === 'card' && option.claim.type !== 'none' && (
        <span className="text-lg leading-6 font-extrabold">{claimWords(t, option)}</span>
      )}
      <span className="text-lg leading-6 font-bold">{index + 1}</span>
    </span>
  );
}

/** What a question (or a card) shows: keys lit, two names, notes on a staff, bars or a path. */
function Drawing({
  visual,
  small = false,
  way,
}: {
  visual: PitchVisual;
  small?: boolean;
  /** Keys only: the arrow of a way (T6). */
  way?: { from: number; to: number } | undefined;
}): ReactNode {
  const { t } = useTranslation();
  const label = small ? '' : visualLabel(t, visual);
  switch (visual.type) {
    case 'keys':
      return (
        <div className="flex w-full flex-col items-center gap-1">
          <PianoKeyboard
            view={visual.keyboard}
            fit
            mini={small}
            label={label}
            noteName={(n) => noteName(n.note)}
            way={way}
          />
          {visual.names && (
            <span className={`${small ? 'text-lg' : 'text-xl'} leading-7 font-extrabold`}>
              {pairText(visual.names)}
            </span>
          )}
        </div>
      );
    case 'names':
      return small ? (
        <span className="text-xl leading-7 font-extrabold">{pairText(visual.pair)}</span>
      ) : (
        <div
          role="img"
          aria-label={label}
          className="flex justify-center rounded-2xl bg-superficie px-4 py-4 text-3xl leading-9 font-extrabold md:rounded-3xl"
        >
          {pairNotes(visual.pair).map(pitchName).join('  –  ')}
        </div>
      );
    case 'staff': {
      // each note on its own small staff: isolated notes, not a melody
      const staves = visual.notes.map((n, i) => (
        <Staff
          key={i}
          option={small}
          oneNote={small}
          label={small ? '' : visualLabel(t, { ...visual, notes: [n] })}
          clef={visual.clef}
          notes={[{ note: pitchedNote(n.letter, n.octave), sign: n.sign }]}
        />
      ));
      return <div className="flex w-full items-center justify-center gap-2">{staves}</div>;
    }
    case 'measure':
      return small ? (
        <MeterScoreView option size="piece" score={visual.score} label="" />
      ) : (
        <MeterScoreView score={visual.score} label={label} />
      );
    case 'path':
      return <PathLine visual={visual} small={small} />;
    // T8: names in a row, steps in a row, notes on one staff
    case 'run':
      return <RunLine visual={visual} small={small} label={label} />;
    case 'steps':
      return <StepsDiagram steps={visual.steps} label={small ? undefined : label} />;
    case 'staffRun':
      return (
        <Staff
          option={small}
          wide={small}
          label={label}
          clef={visual.clef}
          notes={visual.notes.map((n, i) =>
            n === null
              ? // an empty place: only its "?" shows, on the middle line
                {
                  note: pitchedNote(visual.clef === 'bass' ? 'D' : 'B', visual.clef === 'bass' ? 3 : 4),
                  tone: 'gap',
                  label: '?',
                }
              : {
                  note: pitchedNote(n.letter, n.octave),
                  sign: n.sign,
                  ...(i === visual.marked ? { tone: 'lit' as const } : {}),
                },
          )}
        />
      );
  }
}

/** T8: names in a row, read from left to right; an empty place is a dashed box. */
function RunLine({
  visual,
  small,
  label,
}: {
  visual: Extract<PitchVisual, { type: 'run' }>;
  small: boolean;
  label: string;
}): ReactNode {
  return (
    <div
      role={small ? undefined : 'img'}
      aria-label={small ? undefined : label}
      className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-extrabold ${small ? 'text-lg leading-7' : 'rounded-2xl bg-superficie px-3 py-3 text-2xl leading-9 md:rounded-3xl'}`}
    >
      {visual.notes.map((n, i) =>
        n ? (
          <span key={i}>{pitchName(n)}</span>
        ) : (
          <span
            key={i}
            className="inline-block h-9 w-11 rounded-lg border-2 border-dashed border-vazio-borda"
            aria-hidden="true"
          />
        ),
      )}
    </div>
  );
}

/** A path: the start, each step and the arrival ("?" for the one asked for). */
function PathLine({ visual, small }: { visual: Extract<PitchVisual, { type: 'path' }>; small: boolean }): ReactNode {
  const { t } = useTranslation();
  const name = (text: string, key: string) => (
    <span key={key} className="rounded-lg border-2 border-borda px-2 py-0.5 font-extrabold">
      {text}
    </span>
  );
  const parts: ReactNode[] = [name(pitchName(visual.start), 'start')];
  visual.steps.forEach((step, i) => {
    parts.push(
      <span key={`s${i}`} className="text-base leading-6 font-semibold text-texto-secundario">
        {stepText(t, step)}
      </span>,
    );
    const arrival = visual.names[i];
    parts.push(name(arrival ? pitchName(arrival) : '?', `n${i}`));
  });
  return (
    <div
      role={small ? undefined : 'img'}
      aria-label={small ? undefined : visualLabel(t, visual)}
      className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 ${small ? 'text-lg leading-7' : 'rounded-2xl bg-superficie px-3 py-3 text-xl leading-8 md:rounded-3xl'}`}
    >
      {parts}
    </div>
  );
}
