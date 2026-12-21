import { CARD_GROUP, type RhythmCard, cardsLine, rhythmSound } from '@clube/games';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../audio/sounds';
import { Button } from '../components/atoms';
import { RhythmLine, SoundButtons, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { groupLabel } from '../game-text/rhythm-text';
import { useHeardSounds } from './heard-sounds';
import { type QuestionViewProps, resultOf } from './question-view';

/** The beats of the rhythms of T5-O17 (4 beats). */
const RHYTHM_BEATS = 4;

/**
 * T5 · Monte a sequência by ear (O17): a rhythm of 4 beats, after 4 clicks of count-in; the 4
 * cards (mínima, semínima, two colcheias, pausa de semínima) each usable many times. The places
 * open once the rhythm has played to its end with the sound on; the cards make no sound before
 * "Pronto". Graded by what it sounds like: ✓ the same rhythm, ~ a place right, ✗ none. After the
 * answer, the right card under each place missed, and what was built can be heard.
 */
export function RhythmSequenceView({ question, game, paused, errorLine, frame }: QuestionViewProps<'rhythmSequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  // the same list while the question lasts: what was heard belongs to it
  const sounds = useMemo(() => [question.heard], [question.heard]);
  const { playing, play, stop, waiting, soundLine } = useHeardSounds(sounds, question);
  const words = question.cards.map((card) => groupLabel(t, CARD_GROUP[card]));
  const cardOf = (word: string): RhythmCard | undefined => question.cards[words.indexOf(word)];
  const right = grade?.result.correctOrder;
  const given = grade && 'order' in grade.answer ? grade.answer.order : undefined;
  const board = useSequenceBoard({
    cards: words,
    places: question.places,
    reusable: true,
    disabled: waiting || game.pending !== undefined || paused,
    answer: right?.map((i) => words[i]!),
    renderWord: (word) => {
      const card = cardOf(word);
      return card ? (
        <>
          <RhythmLine option size="place" groups={[CARD_GROUP[card]]} label="" />
          <span className="sr-only">{word}</span>
        </>
      ) : (
        word
      );
    },
    cardsLabel: t('rhythm.labels.cards'),
    drawn: true,
    onReady: (order) => {
      stop();
      game.answer({ order });
    },
  });
  const result = grade ? resultOf(grade.result) : undefined;
  const playMine = () => {
    if (!given) return;
    stop();
    void stopSounds().then(() => playSound(rhythmSound(cardsLine(given.map((i) => question.cards[i]!)), RHYTHM_BEATS)));
  };
  return (
    <RoundTemplate
      {...frame}
      question={t('rhythm.questions.sequence')}
      questionHint={grade ? undefined : t('rhythm.hints.sequence')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <SoundButtons count={1} playing={playing} onPlay={() => void play([0])} />
          {!grade && soundLine}
          {board.places}
          {grade && result !== 'correct' && (
            <Button variant="secondary" fullWidth onClick={playMine}>
              {t('rhythm.feedback.yourLine')}
            </Button>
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
        grade &&
        result && (
          <Feedback
            key={current}
            result={result}
            title={t(`rhythm.feedback.${result}`)}
            line={t(result === 'correct' ? 'rhythm.feedback.sequenceRight' : 'rhythm.feedback.sequenceWrong')}
            onListen={() => void play([0])}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
