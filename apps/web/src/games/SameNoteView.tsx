import { otherClef } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { playNote } from '../audio/piano';
import { AnswerGrid, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName, placeInClef } from '../game-text/clef-text';
import { staffNoteName } from '../game-text/staff-text';
import { sameNoteFeedback } from '../game-text/write-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';

/** "Qual pauta mostra a mesma nota?": a note on one clef, and 2 small staves on the other. */
export function SameNoteView({ question, game, paused, errorLine, frame }: QuestionViewProps<'sameNote'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { note, options } = question;
  const rightAt = grade?.result.correctIndex;
  const correct = Boolean(grade?.result.isCorrect);
  const play = () => void playNote(note);
  const noteClef = question.clefSign ?? 'treble';
  const optionsClef = otherClef(noteClef);
  const clef = clefName(t, noteClef);
  const feedback = rightAt === undefined ? undefined : sameNoteFeedback(t, question, rightAt, correct);
  return (
    <RoundTemplate
      {...frame}
      question={t('staff.sameNote.question')}
      tight={Boolean(grade)}
      stimulus={
        <Staff
          // A3–E4 go below the treble staff and above the bass staff
          tall={noteClef === 'bass' ? 'above' : 'below'}
          clef={noteClef}
          notes={[{ note, tone: correct ? 'correct' : undefined }]}
          label={
            grade
              ? t('lightning.staffLabelAnswered', { note: staffNoteName(t, note), clef })
              : t('lightning.staffLabel', { clef })
          }
        />
      }
      answers={
        <>
          <AnswerGrid
            key={current}
            options={options.map((option, i) =>
              t('staff.sameNote.optionLabel', {
                number: i + 1,
                place: placeInClef(t, option, optionsClef),
                clef: clefName(t, optionsClef),
              }),
            )}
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
            renderOption={(i) => (
              <span className="flex w-full flex-col items-center" aria-hidden="true">
                <Staff
                  option
                  oneNote
                  tall={optionsClef === 'bass' ? 'above' : 'below'}
                  clef={optionsClef}
                  label=""
                  notes={[{ note: options[i]! }]}
                />
                {t('staff.sameNote.option', { number: i + 1 })}
              </span>
            )}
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
            result={correct ? 'correct' : 'wrong'}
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
