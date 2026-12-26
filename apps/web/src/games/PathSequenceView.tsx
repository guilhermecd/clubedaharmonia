import { midiOf, pathKeys } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { pathSequenceFeedback, pitchName, stepText } from '../game-text/pitch-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/**
 * T7.10 · Monte o caminho (Q2, Q5): from the start, the arrival of each step put in its place from
 * a bank of names, one more than the places. Each card goes to one place. The steps show above the
 * places; nothing sounds before the answer. ✓ every place, ~ at least half, ✗ the rest; after the
 * answer, the right path sounds from its start.
 */
export function PathSequenceView({ question, game, paused, errorLine, frame }: QuestionViewProps<'pathSequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const words = question.cards.map(pitchName);
  const right = grade?.result.correctOrder;
  const given = grade && 'order' in grade.answer ? grade.answer.order : undefined;
  const { playStaffNotes } = useStaffPlayer([], current);
  const board = useSequenceBoard({
    cards: words,
    places: question.steps.length,
    disabled: game.pending !== undefined || paused,
    answer: right?.map((i) => words[i]!),
    cardsLabel: t('pitch.sequence.cards'),
    onReady: (order) => game.answer({ order }),
  });
  // the right path, from the start (the keys of each step)
  const arrivals = pathKeys(midiOf(question.start), question.steps);
  const playRight = () =>
    void playStaffNotes([
      question.start,
      ...arrivals.map((key) => question.cards.find((c) => midiOf(c) === key) ?? question.start),
    ]);
  const result = grade ? resultOf(grade.result) : undefined;
  const feedback = result && given && right && pathSequenceFeedback(t, question, result, given, right);
  return (
    <RoundTemplate
      {...frame}
      question={t('pitch.sequence.question')}
      questionHint={grade ? undefined : t('pitch.hints.path')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <p className="text-center text-xl leading-7 font-extrabold">
            {t('pitch.sequence.start', { note: pitchName(question.start) })}
          </p>
          <ol
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${question.steps.length}, minmax(0, 1fr))` }}
          >
            {question.steps.map((step, i) => (
              <li key={i} className="text-center text-lg leading-6 font-semibold text-texto-secundario">
                {stepText(t, step)}
              </li>
            ))}
          </ol>
          {board.places}
        </div>
      }
      answers={
        <>
          {board.cards}
          {errorLine}
        </>
      }
      feedback={
        grade &&
        feedback && (
          <Feedback
            key={current}
            result={result!}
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
