import { stemOf } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { AnswerGrid, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { stemCardText, stemMistake } from '../game-text/stem-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { useStaffPlayer } from './staff-player';

/**
 * Ache o erro about stems: 4 notes, one with a wrong stem. After the answer its card shows the
 * right stem, with the wrong one dashed, and the 4 notes sound in order.
 */
export function StemSpotView({ question, game, paused, errorLine, frame }: QuestionViewProps<'stemSpot'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const { options } = question;
  const rightAt = grade?.result.correctIndex;
  const wrongCard = rightAt === undefined ? undefined : options[rightAt];
  const play = () => void playStaffNotes(options.map((card) => card.note));
  return (
    <RoundTemplate
      {...frame}
      question={t('staff.stems.question')}
      tight={Boolean(grade)}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={options.map((card, i) => stemCardText(t, card, i + 1))}
            correctIndex={rightAt}
            chosenIndex={grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined}
            pendingIndex={game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined}
            onChoose={(index) => {
              if (!grade && game.pending === undefined) play();
              game.answer({ optionIndex: index });
            }}
            keyboard={!paused}
            compact
            cornerMark
            renderOption={(i) => {
              const { note, stem } = options[i]!;
              const tone = litEvent === undefined || litEvent === i ? 'plain' : 'faded';
              const shown = i === rightAt ? { stem: stemOf(note, 'treble'), oldStem: stem } : { stem };
              return (
                <span className="flex w-full justify-center" aria-hidden="true">
                  <Staff option oneNote label="" notes={[{ note, tone, ...shown }]} />
                </span>
              );
            }}
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, options.length)}
      feedback={
        wrongCard &&
        grade && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={t(grade.result.isCorrect ? 'staff.correct' : 'staff.spot.wrong')}
            line={stemMistake(t, wrongCard)}
            onListen={play}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
