import type { Move } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { soundLength } from '../audio/sounds';
import { HeardLengths, SoundButtons, WayArrows, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { substageTitle } from '../game-text/trail-text';
import { orderFeedback, pathFeedback, withReview } from '../game-text/t1-text';
import { useHeardSounds } from './heard-sounds';
import type { QuestionViewProps } from './question-view';

/**
 * T1 v2.0, Monte a sequência with sounds (one view per question: use it with a `key`).
 * - ATO and TO: 3 cards that look the same ("Som 1" to "Som 3", in the order they first play); the
 *   "Ouvir" buttons play each one as often as wanted; a card tapped goes to the next place, from the
 *   lowest (shortest) to the highest (longest). No card is extra.
 * - DO: the melody, and a bank of 3 arrows (Sobe, Repete, Desce), each usable many times: one for
 *   each move from a note to the next. The first note is not named.
 * The places open once every sound has played to its end, with the sound on. ✓ all, ~ some, ✗ none.
 */
export function SoundSequenceView({ question, game, paused, errorLine, frame }: QuestionViewProps<'soundSequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { playing, play, stop, waiting, soundLine } = useHeardSounds(question.sounds, question);
  const path = question.ask === 'path';
  const arrows = question.arrows ?? [];
  const words: string[] = path
    ? arrows.map((a) => t(`soundSequence.arrows.${a}`))
    : question.sounds.map((_, i) => t('soundSequence.card', { number: i + 1 }));
  const right = grade?.result.correctOrder;
  const given = grade && 'order' in grade.answer ? grade.answer.order : undefined;
  const arrowOf = (word: string): Move | undefined => arrows[words.indexOf(word)];
  const board = useSequenceBoard({
    cards: words,
    places: question.places,
    reusable: path,
    disabled: waiting || game.pending !== undefined || paused,
    answer: right?.map((i) => words[i]!),
    renderWord: path
      ? (word) => {
          const way = arrowOf(word);
          return way ? <WayArrows way={way} label={word} compact /> : word;
        }
      : undefined,
    cardsLabel: t(`soundSequence.cards.${question.ask}`),
    onReady: (order) => {
      stop();
      game.answer({ order });
    },
  });
  const feedback =
    grade && right && given
      ? path
        ? pathFeedback(
            t,
            right.map((i) => arrows[i]!),
            given.map((i) => arrows[i]!),
          )
        : orderFeedback(t, right, given, question.ask === 'lengthOrder' ? 'lengthOrder' : 'pitchOrder')
      : undefined;
  // T1.7 reviews: after a mistake, the part to take up again
  const shown =
    feedback && grade
      ? withReview(t, feedback, question.reviewOf, grade.result.isCorrect, (p) => substageTitle(t, p, '2.0'))
      : undefined;
  const ends = path ? undefined : (question.ask as 'pitchOrder' | 'lengthOrder');
  return (
    <RoundTemplate
      {...frame}
      question={t(`soundSequence.question.${question.ask}`)}
      questionHint={grade ? undefined : t(`soundSequence.hint.${question.ask}`)}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <SoundButtons count={question.sounds.length} playing={playing} onPlay={(i) => void play([i])} />
          {!grade && soundLine}
          {board.places}
          {grade && question.ask === 'lengthOrder' && (
            // TO: only after the answer, how long each card lasted
            <HeardLengths lengths={question.sounds.map(soundLength)} names={words} label={t('listen.bars.heard')} />
          )}
          {ends && (
            // where the order starts and ends, under the first and the last place
            <p className="flex justify-between text-base leading-6 font-semibold text-texto-secundario">
              <span>{t(`soundSequence.ends.${ends}.first`)}</span>
              <span>{t(`soundSequence.ends.${ends}.last`)}</span>
            </p>
          )}
        </div>
      }
      answers={
        <>
          {board.cards}
          {errorLine}
        </>
      }
      feedback={
        shown &&
        grade && (
          <Feedback
            key={current}
            result={shown.result}
            title={shown.title}
            line={shown.line}
            onListen={() => void play(question.sounds.map((_, i) => i))}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
