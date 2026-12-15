import { useTranslation } from 'react-i18next';
import { Icon } from '../components/atoms';
import { AnswerGrid, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { barePlace, placeInClef } from '../game-text/clef-text';
import { letterName } from '../game-text/keyboard-text';
import { staffNoteName } from '../game-text/staff-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { useStaffPlayer } from './staff-player';

/**
 * Ache o erro: 4 cards with a note and a name, and one of the names is wrong. The whole card
 * is the button. After the answer the wrong card shows its right name and the 4 notes sound,
 * in the order of the cards, the one sounding in front.
 */
export function SpotView({ question, game, part, paused, errorLine, frame }: QuestionViewProps<'spot'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const { options } = question;
  const clef = question.clefSign ?? 'treble';
  const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const rightAt = grade?.result.correctIndex;
  const wrongCard = rightAt === undefined ? undefined : options[rightAt];
  // the 4 cards of these parts keep the same height in every question
  const tall = part === 'T4.3' || part === 'T4.4';
  const play = () => void playStaffNotes(options.map((card) => card.note));

  const names = wrongCard && { written: letterName(wrongCard.letter), note: staffNoteName(t, wrongCard.note) };
  const feedback =
    wrongCard &&
    names &&
    (grade?.result.isCorrect
      ? { title: t('staff.correct'), line: t('staff.spot.rightLine', names) }
      : {
          title: t('staff.spot.wrong'),
          line: t('staff.spot.wrongLine', { ...names, place: barePlace(t, wrongCard.note, clef) }),
        });

  return (
    <RoundTemplate
      {...frame}
      question={t('staff.spot.question')}
      tight={Boolean(grade)}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={options.map((card, i) =>
              t('staff.spot.card', {
                number: i + 1,
                place: placeInClef(t, card.note, clef),
                note: letterName(card.letter),
              }),
            )}
            correctIndex={rightAt}
            chosenIndex={chosenAt}
            pendingIndex={pendingAt}
            onChoose={(index) => {
              if (!grade && game.pending === undefined) play();
              game.answer({ optionIndex: index });
            }}
            keyboard={!paused}
            compact
            plain
            renderOption={(i) => {
              const card = options[i]!;
              const corrected = i === rightAt;
              return (
                <span className="flex w-full flex-col items-center" aria-hidden="true">
                  <Staff
                    option
                    oneNote
                    tall={tall}
                    clef={clef}
                    label=""
                    notes={[{ note: card.note, tone: litEvent === undefined || litEvent === i ? 'plain' : 'faded' }]}
                  />
                  <span className="flex items-center gap-1.5">
                    {corrected && <Icon name="check" size={20} />}
                    {i === chosenAt && !corrected && <Icon name="cross" size={20} />}
                    {corrected && <s className="font-semibold">{letterName(card.letter)}</s>}
                    {letterName(corrected ? card.note.note.letter : card.letter)}
                  </span>
                </span>
              );
            }}
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, options.length)}
      feedback={
        feedback &&
        grade && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={feedback.title}
            line={feedback.line}
            onListen={play}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
