import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type AnswerKeyState, AnswerKey, Button } from '../components/atoms';
import { SoundButtons } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { substageTitle } from '../game-text/trail-text';
import { twoChangedFeedback, withReview } from '../game-text/t1-text';
import { listenQuestionText, optionLabel } from '../game-text/listen-text';
import { useHeardSounds } from './heard-sounds';
import type { QuestionViewProps } from './question-view';

/**
 * T1 v2.0 (X2) · "Quais duas características mudaram?": the two sounds, then exactly `choose` of
 * Altura, Duração and Intensidade, chosen and unchosen at will (a third tap replaces the first one
 * chosen), sent with "Pronto". ✓ both, ~ one of them. One view per question: use it with a `key`.
 */
export function ChangesView({ question, game, paused, errorLine, frame }: QuestionViewProps<'listen'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { playing, play, stop, waiting, soundLine } = useHeardSounds(question.sounds, question);
  const [chosen, setChosen] = useState<number[]>([]);
  const count = question.choose ?? 2;
  const right = grade?.result.correctIndexes;
  const sent = grade && 'optionIndexes' in grade.answer ? grade.answer.optionIndexes : undefined;
  const open = !grade && !waiting && game.pending === undefined && !paused;
  const toggle = (i: number) =>
    setChosen((now) =>
      now.includes(i) ? now.filter((c) => c !== i) : now.length < count ? [...now, i] : [...now.slice(1), i],
    );
  const stateOf = (i: number): AnswerKeyState => {
    if (right && sent) return right.includes(i) ? 'correct' : sent.includes(i) ? 'wrong' : 'dimmed';
    if (game.pending) return chosen.includes(i) ? 'pending' : 'waiting';
    if (waiting) return 'waiting';
    return chosen.includes(i) ? 'selected' : 'idle';
  };
  const feedback =
    right && sent
      ? withReview(t, twoChangedFeedback(t, question, right, sent), question.reviewOf, grade.result.isCorrect, (p) =>
          substageTitle(t, p, '2.0'),
        )
      : undefined;
  return (
    <RoundTemplate
      {...frame}
      question={listenQuestionText(t, question).title}
      questionHint={grade ? undefined : t('listen.t1.chooseTwo')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <SoundButtons count={question.sounds.length} playing={playing} onPlay={(i) => void play([i])} />
          {!grade && soundLine}
        </div>
      }
      answers={
        <>
          <div role="group" aria-label={t('listen.t1.chooseTwo')} className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {/* one under the other on phones: "Intensidade" does not fit a third of 360 px */}
            {question.options.map((option, i) => (
              <AnswerKey
                key={i}
                label={optionLabel(t, option)}
                state={stateOf(i)}
                compact
                onChoose={() => open && toggle(i)}
              />
            ))}
          </div>
          {!grade && (
            <Button
              fullWidth
              disabled={chosen.length !== count || !open}
              onClick={() => {
                stop();
                game.answer({ optionIndexes: [...chosen] });
              }}
            >
              {t('sequence.ready')}
            </Button>
          )}
          {errorLine}
        </>
      }
      feedback={
        feedback &&
        grade && (
          <Feedback
            key={current}
            result={feedback.result}
            title={feedback.title}
            line={feedback.line}
            onListen={() => void play(question.sounds.map((_, i) => i))}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
