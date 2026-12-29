import { type IntervalOption, type IntervalVisual, inARow, together } from '@clube/games';
import { type PitchedNote, midiOf } from '@clube/theory';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../audio/sounds';
import { Icon } from '../components/atoms';
import { AnswerGrid, MeterScoreView, PianoKeyboard, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  className,
  intervalClaimText,
  intervalFeedbackLine,
  intervalFeedbackTitle,
  intervalOptionText,
  intervalQuestionText,
  intervalVisualLabel,
  isDrawnInterval,
  notesOf,
  pairArrow,
  semitonesText,
} from '../game-text/interval-text';
import { noteName, pitchName } from '../game-text/note-name';
import { scaleName } from '../game-text/scale-name';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/** What a question can play after its answer: the two notes, as they are shown (in a row or together). */
export function soundOfVisual(visual: IntervalVisual | undefined) {
  if (visual?.type === 'keys') return inARow([visual.from, visual.to]);
  const pair = notesOf(visual);
  if (!pair) return undefined;
  const keys = pair.map(midiOf);
  return visual?.type === 'staff' && visual.together ? together(keys) : inARow(keys);
}

/**
 * T10 · Relâmpago and Ache o erro about intervals: two notes by their names, on one staff, on the
 * keys, in a scale or in a bar, and 2 to 4 answers. Nothing sounds before the answer (the question is
 * about the writing); after it, the two notes can be heard.
 */
export function IntervalView({ question, game, paused, frame }: QuestionViewProps<'noteInterval'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const text = intervalQuestionText(t, question);
  const words = question.options.map((o, i) => intervalOptionText(t, o, i));
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightIndex = grade?.result.correctIndex;
  const drawn = question.options.some(isDrawnInterval);
  // a card with only words (an inversion, a statement) is a sentence; long answers too
  const wide =
    question.options.some((o) => o.kind === 'card' && !o.visual) || words.some((w) => !drawn && w.length > 22);
  const right = rightIndex === undefined ? undefined : question.options[rightIndex];
  const heard =
    soundOfVisual(question.visual) ??
    (right?.kind === 'pair' ? inARow(right.pair.map(midiOf)) : undefined) ??
    (right?.kind === 'card' ? soundOfVisual(right.visual) : undefined);
  const listen = () => {
    if (!heard) return;
    void stopSounds()
      .catch(() => undefined)
      .then(() => playSound(heard))
      .catch(() => undefined);
  };
  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={question.visual && <IntervalDrawing visual={question.visual} />}
      tight={Boolean(grade) && (drawn || question.visual?.type === 'measure')}
      answers={
        <AnswerGrid
          key={current}
          options={words}
          correctIndex={rightIndex}
          chosenIndex={chosenIndex}
          pendingIndex={pendingIndex}
          onChoose={(index) => game.answer({ optionIndex: index })}
          keyboard={!paused}
          columns={wide ? 1 : 2}
          compact={!drawn && words.some((w) => w.length > 8)}
          plain={drawn}
          renderOption={
            drawn
              ? (i) => (
                  <DrawnOption
                    option={question.options[i]!}
                    index={i}
                    mark={i === rightIndex ? 'check' : i === chosenIndex ? 'cross' : undefined}
                  />
                )
              : undefined
          }
        />
      }
      answersHint={shortcutsHint(t, question.options.length)}
      feedback={
        grade &&
        rightIndex !== undefined && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={intervalFeedbackTitle(t, grade.result.isCorrect ? 'correct' : 'wrong')}
            line={intervalFeedbackLine(t, question, rightIndex)}
            onListen={heard ? listen : undefined}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** The inside of a drawn option: the drawing, what the card says, and its number with ✓ or ✗ after the answer. */
function DrawnOption({
  option,
  index,
  mark,
}: {
  option: IntervalOption;
  index: number;
  mark: 'check' | 'cross' | undefined;
}): ReactNode {
  const { t } = useTranslation();
  const visual: IntervalVisual | undefined =
    option.kind === 'card'
      ? option.visual
      : option.kind === 'pair' && option.clef
        ? { type: 'staff', clef: option.clef, pair: option.pair }
        : undefined;
  return (
    <span className="flex w-full flex-col items-center gap-1 py-1" aria-hidden="true">
      {visual && <IntervalDrawing visual={visual} small />}
      {option.kind === 'card' && (
        <span className="text-lg leading-6 font-extrabold">{intervalClaimText(t, option.claim)}</span>
      )}
      <span className="flex items-center gap-1 text-lg leading-6 font-bold">
        {mark && <Icon name={mark} size={20} />}
        {index + 1}
      </span>
    </span>
  );
}

/** A card with one big line of words: two names, a class, a distance. */
function Big({ children, label, note }: { children: ReactNode; label: string; note?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="flex flex-col items-center gap-1 rounded-2xl bg-superficie px-4 py-4 text-3xl leading-9 font-extrabold md:rounded-3xl"
    >
      <span>{children}</span>
      {note && <span className="text-lg leading-7 font-bold">{note}</span>}
    </div>
  );
}

/** What a question (or a card) shows. */
export function IntervalDrawing({ visual, small = false }: { visual: IntervalVisual; small?: boolean }): ReactNode {
  const { t } = useTranslation();
  const label = small ? '' : intervalVisualLabel(t, visual);
  switch (visual.type) {
    case 'names':
      return small ? (
        <span className="text-xl leading-7 font-extrabold">{pairArrow(visual.pair)}</span>
      ) : (
        <Big label={label}>{pairArrow(visual.pair)}</Big>
      );
    case 'staff':
      return (
        <Staff
          option={small}
          label={label}
          clef={visual.clef}
          notes={visual.pair.map((note) => ({ note }))}
          together={visual.together}
        />
      );
    case 'pairs':
      return (
        <div role="img" aria-label={label} className="grid grid-cols-2 gap-3">
          {visual.pairs.map((pair, i) => (
            <span
              key={i}
              className="flex flex-col items-center rounded-2xl bg-superficie px-2 py-3 text-2xl leading-8 font-extrabold md:rounded-3xl"
            >
              <span className="text-lg leading-7 font-bold">
                {t(i === 0 ? 'interval.labels.firstPair' : 'interval.labels.secondPair')}
              </span>
              {pairArrow(pair)}
            </span>
          ))}
        </div>
      );
    case 'keys':
      return (
        <PianoKeyboard
          view={{ ...visual.keyboard, lit: [...new Set([visual.from, visual.to])] }}
          fit
          label={label}
          noteName={(n) => noteName(n.note)}
          way={visual.from === visual.to ? undefined : { from: visual.from, to: visual.to }}
        />
      );
    case 'scale':
      return <ScaleRow visual={visual} label={label} />;
    case 'measure':
      return small ? (
        <MeterScoreView option size="piece" score={visual.score} label="" />
      ) : (
        <MeterScoreView score={visual.score} label={label} />
      );
    case 'class':
      return <Big label={label}>{className(t, visual.interval)}</Big>;
    case 'number':
      return <Big label={label}>{t('interval.number', { number: visual.value })}</Big>;
    case 'semitones':
      return <Big label={label}>{semitonesText(t, visual.value)}</Big>;
    case 'order':
      return (
        <Big label={label} note={`${className(t, visual.interval)} ${t(`interval.ways.${visual.direction}`)}`}>
          {pitchName(visual.from)}
        </Big>
      );
    case 'change':
      return (
        <Big label={label} note={t(visual.semitones > 0 ? 'interval.shown.change_1' : 'interval.shown.change_-1')}>
          {pairArrow(visual.pair)}
        </Big>
      );
    case 'respell':
      return (
        <Big label={label} note={t('interval.shown.respell', { interval: className(t, visual.interval) })}>
          {pairArrow(visual.pair)}
        </Big>
      );
  }
}

/** A scale by its names with their degrees, and the two notes asked about in boxes, 1st and 2nd. */
function ScaleRow({ visual, label }: { visual: Extract<IntervalVisual, { type: 'scale' }>; label: string }) {
  const { t } = useTranslation();
  const place = (i: number) => (i === visual.from ? 1 : i === visual.to ? 2 : undefined);
  return (
    <div
      role="img"
      aria-label={label}
      className="flex flex-col items-center gap-2 rounded-2xl bg-superficie px-2 py-3 md:rounded-3xl"
    >
      <span className="text-lg leading-7 font-bold">{scaleName(t, visual.tonic, visual.mode)}</span>
      <div className="grid w-full max-w-xl grid-cols-8">
        {visual.notes.map((n: PitchedNote, i) => {
          const at = place(i);
          return (
            <span key={i} className="flex flex-col items-center">
              <span
                className={`flex h-10 w-full items-center justify-center rounded-lg text-lg leading-6 font-extrabold ${at ? 'border-3 border-destaque' : ''}`}
              >
                {pitchName(n)}
              </span>
              <span className="text-base leading-6 font-semibold text-texto-secundario">
                {at === 1
                  ? '●'
                  : at === 2
                    ? midiOf(visual.notes[visual.to]!) > midiOf(visual.notes[visual.from]!)
                      ? '↑'
                      : '↓'
                    : ''}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
