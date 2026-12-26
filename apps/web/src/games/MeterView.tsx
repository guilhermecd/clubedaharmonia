import type { MeterOption, MeterScore, PublicMeterQuestion } from '@clube/games';
import type { RhythmSymbol } from '@clube/theory';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/atoms';
import { AnswerGrid, MeterScoreView, PulseDiagramView } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  meterFeedbackLine,
  meterOptionWords,
  meterQuestionText,
  pulsesLabel,
  scoreLabel,
  timeText,
} from '../game-text/meter-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { useQuestionChoice } from './question-state';

/** A figure or rest alone, drawn like the stretches (with its dot). */
const symbolScore = (symbol: RhythmSymbol): MeterScore => ({ notes: [symbol], bars: [], end: 'none' });

/** Options drawn inside their buttons; the others are words. */
const DRAWN = new Set<MeterOption['kind']>(['score', 'pulses', 'symbol']);

/**
 * T6 · Relâmpago and Ache o erro about the bar: a written stretch, marks of the pulse or a time
 * signature, and 2 to 4 answers (words, numbers, time signatures, figures, cards). Every option is
 * drawn the same way, so none stands out. E4 (`confirm`): a numbered place is chosen first, the
 * bar shows there, and "Pronto" sends it. Nothing sounds: the question is about the writing.
 */
export function MeterView({ question, game, paused, errorLine, frame }: QuestionViewProps<'meter'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const [chosen, choose] = useQuestionChoice<number>(current);
  const text = meterQuestionText(t, question);
  const words = question.options.map((o, i) => meterOptionWords(t, o, i));
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightIndex = grade?.result.correctIndex;
  const drawn = question.options.some((o) => DRAWN.has(o.kind));
  const cards = question.options.some((o) => o.kind === 'score' || o.kind === 'pulses');
  const count = question.options.length;
  // long cards and long rows of marks one under the other, as wide as the screen
  const wide = question.options.some(
    (o) => (o.kind === 'score' && o.score.notes.length > 4) || (o.kind === 'pulses' && o.diagram.marks.length > 4),
  );
  const busy = game.pending !== undefined || paused;
  // E4: the bar drawn where it was chosen, then where it goes
  const barAt = question.confirm ? (grade ? rightIndex : chosen) : undefined;

  const answers = (
    <>
      <AnswerGrid
        key={current}
        options={words}
        correctIndex={rightIndex}
        chosenIndex={chosenIndex}
        pendingIndex={pendingIndex}
        selectedIndex={question.confirm ? chosen : undefined}
        onChoose={(index) => {
          if (question.confirm) {
            if (game.pending === undefined) choose(index);
          } else game.answer({ optionIndex: index });
        }}
        keyboard={!paused}
        columns={wide ? 1 : count === 3 ? 3 : 2}
        compact={!drawn && words.some((w) => w.length > 8)}
        plain={drawn}
        cornerMark={drawn}
        renderOption={drawn ? (i) => <DrawnOption option={question.options[i]!} index={i} /> : undefined}
      />
      {question.confirm && !grade && (
        <Button
          fullWidth
          disabled={chosen === undefined || busy}
          onClick={() => chosen !== undefined && game.answer({ optionIndex: chosen })}
        >
          {t('sequence.ready')}
        </Button>
      )}
      {errorLine}
    </>
  );

  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={grade ? undefined : text.hint}
      stimulus={<Visual question={question} barAt={barAt} />}
      tight={Boolean(grade) && cards}
      answers={answers}
      answersHint={shortcutsHint(t, count)}
      feedback={
        grade &&
        rightIndex !== undefined && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={t(grade.result.isCorrect ? 'rhythm.feedback.correct' : 'rhythm.feedback.wrong')}
            line={meterFeedbackLine(t, question, rightIndex)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** A drawn option: a card, marks of the pulse or a figure, in the color of the button's text. */
function DrawnOption({ option, index }: { option: MeterOption; index: number }): ReactNode {
  const drawing =
    option.kind === 'score' ? (
      <MeterScoreView option size="piece" score={option.score} label="" />
    ) : option.kind === 'pulses' ? (
      <PulseDiagramView option diagram={option.diagram} label="" />
    ) : option.kind === 'symbol' ? (
      <MeterScoreView option score={symbolScore(option.symbol)} label="" />
    ) : null;
  return (
    <span className="flex w-full flex-col items-center gap-1 py-1" aria-hidden="true">
      {drawing}
      {option.kind !== 'symbol' && <span className="text-lg leading-6 font-bold">{index + 1}</span>}
    </span>
  );
}

/** What the question shows above the answers. */
function Visual({ question, barAt }: { question: PublicMeterQuestion; barAt: number | undefined }): ReactNode {
  const { t } = useTranslation();
  const v = question.visual;
  if (!v) return null;
  switch (v.type) {
    case 'score':
      return <MeterScoreView score={v.score} label={scoreLabel(t, v.score)} barAt={barAt} />;
    case 'pulses':
      return (
        <div className="flex justify-center rounded-2xl bg-superficie px-3 py-3 text-pauta md:rounded-3xl">
          <PulseDiagramView diagram={v.diagram} label={pulsesLabel(t, v.diagram)} />
        </div>
      );
    case 'meter': {
      const score: MeterScore = { time: v.time, ...(v.sign ? { sign: v.sign } : {}), notes: [], bars: [], end: 'none' };
      const sign = v.sign === 'common' ? 'C' : v.sign === 'cut' ? t('meter.labels.cut') : timeText(v.time);
      return <MeterScoreView score={score} label={t('meter.labels.time', { time: sign })} />;
    }
    default:
      return null;
  }
}
