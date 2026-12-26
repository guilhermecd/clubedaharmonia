import { useTranslation } from 'react-i18next';
import { PairsBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { notePairsFeedback, pitchName, spokenName } from '../game-text/pitch-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/**
 * T7 · Pares of names with the same sound (E2: Dó♯ ↔ Ré♭; E5: Mi♯ ↔ Fá): three names on the left,
 * three on the right in another order. Linked like the notes of Pares; ✓ all 3, ~ 1, ✗ none. After
 * the answer, each name on the left sounds: the same key as its partner.
 */
export function NotePairsView({ question, game, paused, errorLine, frame }: QuestionViewProps<'notePairs'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const play = () => void playStaffNotes([...question.left]);
  const matches = grade?.result.correctPairs;
  const drawn = (notes: typeof question.left) =>
    notes.map((n) => ({
      label: spokenName(t, {
        letter: n.note.letter,
        sign: n.note.accidental > 0 ? 'sharp' : n.note.accidental < 0 ? 'flat' : 'none',
      }),
      content: <span className="text-2xl leading-8 font-extrabold">{pitchName(n)}</span>,
    }));
  const result = grade ? resultOf(grade.result) : undefined;
  const feedback = result && notePairsFeedback(t, result);
  return (
    <RoundTemplate
      {...frame}
      question={t('pitch.pairs.question')}
      tight={Boolean(grade)}
      answers={
        <>
          <PairsBoard
            key={current}
            cards={[]}
            names={[]}
            drawings={{ cards: drawn(question.left), partners: drawn(question.right) }}
            disabled={game.pending !== undefined || paused}
            matches={matches}
            sounding={litEvent}
            onReady={(pairs) => {
              play();
              game.answer({ pairs });
            }}
          />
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
            onListen={play}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
