import type { ChordOption, ChordVisual } from '@clube/games';
import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../audio/sounds';
import { Icon } from '../components/atoms';
import { AnswerGrid, AttacksDrawing, MeterScoreView, Staff, WordCard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  chordClaimText,
  chordFeedbackLine,
  chordFeedbackTitle,
  chordNames,
  chordOptionText,
  chordQuestionText,
  chordVisualLabel,
  contextText,
  isDrawnChord,
  letterText,
  symbolText,
} from '../game-text/chord-text';
import { pitchName, spelledName } from '../game-text/note-name';
import { scaleName } from '../game-text/scale-name';
import { soundOfChord } from './chord-sound';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/**
 * Relâmpago and Ache o erro about chords: names, a staff, a symbol, points in time, a scale or a
 * stretch of symbols, and 2 to 4 answers. Nothing sounds before the answer (the question is about the
 * writing); after it, the chord can be heard. What the material says of a symbol goes under it.
 */
export function ChordView({ question, game, paused, frame }: QuestionViewProps<'chord'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const text = chordQuestionText(t, question);
  const words = question.options.map((o, i) => chordOptionText(t, o, i));
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightIndex = grade?.result.correctIndex;
  const drawn = question.options.some(isDrawnChord);
  // a sentence goes on a line of its own
  const wide = !drawn && words.some((w) => w.length > 22);
  const heard = rightIndex === undefined ? undefined : soundOfChord(question, rightIndex);
  const listen = () => {
    if (!heard) return;
    void stopSounds()
      .catch(() => undefined)
      .then(() => playSound(heard))
      .catch(() => undefined);
  };
  const result = grade?.result.isCorrect ? 'correct' : 'wrong';
  return (
    <RoundTemplate
      {...frame}
      beside
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={
        (question.visual || question.context) && (
          <div className="flex flex-col gap-2">
            {question.visual && <ChordDrawing visual={question.visual} />}
            {question.context && <ContextLine>{contextText(t, question.context)}</ContextLine>}
          </div>
        )
      }
      tight={Boolean(grade) && (drawn || question.visual?.type === 'staff')}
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
            result={result}
            title={chordFeedbackTitle(t, result)}
            line={chordFeedbackLine(t, question, rightIndex)}
            onListen={heard ? listen : undefined}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** What the material says of the symbols: part of the question, so it reads as well as the rest of it. */
export function ContextLine({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border-2 border-borda px-3 py-2 text-lg leading-7 font-bold">{children}</p>;
}

/** The inside of a drawn option: the drawing, what the card says, and its number with ✓ or ✗ after the answer. */
function DrawnOption({
  option,
  index,
  mark,
}: {
  option: ChordOption;
  index: number;
  mark: 'check' | 'cross' | undefined;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <span className="flex w-full flex-col items-center gap-1 py-1" aria-hidden="true">
      {option.kind === 'staff' && (
        <ChordDrawing visual={{ type: 'staff', clef: option.clef, notes: option.notes }} small />
      )}
      {option.kind === 'score' && <MeterScoreView option size="option" score={option.score} label="" />}
      {option.kind === 'card' && (
        <>
          <ChordDrawing visual={option.visual} small />
          <span className="text-lg leading-6 font-extrabold">{chordClaimText(t, option.claim)}</span>
        </>
      )}
      <span className="flex items-center gap-1 text-lg leading-6 font-bold">
        {mark && <Icon name={mark} size={20} />}
        {index + 1}
      </span>
    </span>
  );
}

/** One of the words of a row, in a box when the question is about it. */
function Boxed({ marked, children }: { marked: boolean; children: ReactNode }) {
  return (
    <span className={`rounded-lg border-3 px-1.5 ${marked ? 'border-destaque' : 'border-transparent'}`}>
      {children}
    </span>
  );
}

/** What a question (or a card) shows. */
function ChordDrawing({ visual, small = false }: { visual: ChordVisual; small?: boolean }): ReactNode {
  const { t } = useTranslation();
  const label = small ? '' : chordVisualLabel(t, visual);
  const words = (content: ReactNode) =>
    small ? (
      <span className="text-xl leading-7 font-extrabold">{content}</span>
    ) : (
      <WordCard label={label}>{content}</WordCard>
    );
  switch (visual.type) {
    case 'names':
      return words(
        visual.marked === undefined ? (
          chordNames(visual.notes)
        ) : (
          <span className="flex flex-wrap items-center justify-center gap-2">
            {visual.notes.map((n, i) => (
              <Boxed key={i} marked={i === visual.marked}>
                {pitchName(n)}
              </Boxed>
            ))}
          </span>
        ),
      );
    case 'staff':
      return (
        <Staff
          option={small}
          together
          label={label}
          clef={visual.clef}
          notes={visual.notes.map((note, i) => ({ note, outlined: i === visual.marked }))}
        />
      );
    case 'attacks':
      return (
        <div role="img" aria-label={label} className="flex justify-center rounded-2xl bg-superficie p-4 md:rounded-3xl">
          <AttacksDrawing heights={visual.heights} together={visual.together} />
        </div>
      );
    case 'symbol':
      return words(symbolText(visual.symbol));
    case 'letter':
      return words(letterText(visual.name));
    case 'note':
      return words(spelledName(visual.name));
    case 'change':
      return words(`${symbolText(visual.from)} → ${symbolText(visual.to)}`);
    case 'scale':
      return (
        <Row
          label={label}
          title={scaleName(t, visual.tonic, visual.mode)}
          items={visual.notes.map(pitchName)}
          marked={visual.marked}
        />
      );
    case 'excerpt':
      return (
        <Row
          label={label}
          title={scaleName(t, visual.tonic, visual.mode)}
          items={visual.symbols.map(symbolText)}
          marked={[visual.marked]}
        />
      );
  }
}

/** The names of a scale or the symbols of a stretch, the ones asked about in boxes; past eight, on two lines. */
function Row({
  label,
  title,
  items,
  marked,
}: {
  label: string;
  title: string;
  items: readonly string[];
  marked: readonly number[];
}) {
  const columns = items.length > 8 ? Math.ceil(items.length / 2) : items.length;
  return (
    <div
      role="img"
      aria-label={label}
      className="flex flex-col items-center gap-2 rounded-2xl bg-superficie px-2 py-3 md:rounded-3xl"
    >
      <span className="text-lg leading-7 font-bold">{title}</span>
      <div
        className="grid w-full max-w-xl gap-y-1"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map((item, i) => (
          <span
            key={i}
            className={`flex h-10 items-center justify-center rounded-lg text-lg leading-6 font-extrabold ${marked.includes(i) ? 'border-3 border-destaque' : ''}`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
