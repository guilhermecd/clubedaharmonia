import { CARD_GROUP, type RhythmCard, cardsLine, measuresSound, notesSound, rhythmSound } from '@clube/games';
import { type MeterNote, QUARTER_BEAT, measureUnits, notesUnits } from '@clube/theory';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../audio/sounds';
import { Button } from '../components/atoms';
import { MeterScoreView, RhythmLine, SoundButtons, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { timeText } from '../game-text/meter-text';
import { groupLabel } from '../game-text/rhythm-text';
import { useHeardSounds } from './heard-sounds';
import { type QuestionViewProps, resultOf } from './question-view';

/** The beats of the rhythms of T5-O17 (4 beats). */
const RHYTHM_BEATS = 4;

/** T6 (O6): the cards as notes of a bar (a colcheia card alone is one note). */
const cardNotes = (cards: readonly RhythmCard[]): MeterNote[] =>
  cards.flatMap((c) =>
    Array.from({ length: CARD_GROUP[c].count }, () => ({ figure: CARD_GROUP[c].figure, rest: CARD_GROUP[c].rest })),
  );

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
    const cards = given.map((i) => question.cards[i]!);
    const time = question.time;
    // T6: the bar over its pulse when it is whole; else the notes over an even pulse, as long as they need
    const notes = cardNotes(cards);
    const units = notesUnits(notes);
    const sound = !time
      ? rhythmSound(cardsLine(cards), RHYTHM_BEATS)
      : units === measureUnits(time)
        ? measuresSound(notes, time)
        : notesSound(notes, Math.max(time.beats, Math.ceil(units / QUARTER_BEAT)));
    void stopSounds().then(() => playSound(sound));
  };
  return (
    <RoundTemplate
      {...frame}
      question={t(question.time ? 'meter.questions.sequence' : 'rhythm.questions.sequence')}
      questionHint={grade ? undefined : t('rhythm.hints.sequence')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          {question.time ? (
            // T6 (O6): the time signature is given beside the sound (the sound never has to tell it)
            <div className="flex items-center justify-center gap-4">
              <MeterScoreView
                option
                size="piece"
                score={{ time: question.time, notes: [], bars: [], end: 'none' }}
                label={t('meter.labels.time', { time: timeText(question.time) })}
              />
              <SoundButtons count={1} playing={playing} onPlay={() => void play([0])} />
            </div>
          ) : (
            <SoundButtons count={1} playing={playing} onPlay={() => void play([0])} />
          )}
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
            line={t(
              result === 'correct'
                ? 'rhythm.feedback.sequenceRight'
                : result === 'partial' && question.partialMinimum !== undefined
                  ? 'meter.feedback.sequencePartial'
                  : 'rhythm.feedback.sequenceWrong',
            )}
            onListen={() => void play([0])}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
