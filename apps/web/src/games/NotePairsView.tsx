import { useTranslation } from 'react-i18next';
import { PairsBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { notePairsFeedback, pitchName, spokenName } from '../game-text/pitch-text';
import { runNames } from '../game-text/scale-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

/**
 * T7 · Pares of names with the same sound (E2: Dó♯ ↔ Ré♭; E5: Mi♯ ↔ Fá): three names on the left,
 * three on the right in another order. Linked like the notes of Pares; ✓ all 3, ~ 1, ✗ none. After
 * the answer, each name on the left sounds: the same key as its partner.
 *
 * T8 (EM20): degrees on the left, each linked to its name in the scale shown above (its names
 * without degrees); after the answer, the scale sounds.
 */
export function NotePairsView({ question, game, paused, frame }: QuestionViewProps<'notePairs'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const degrees = question.degrees;
  const play = () => void playStaffNotes([...(degrees ? (question.run ?? question.right) : question.left)]);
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
  const feedback = result && notePairsFeedback(t, result, Boolean(degrees));
  return (
    <RoundTemplate
      {...frame}
      question={t(degrees ? 'scale.pairs.question' : 'pitch.pairs.question')}
      stimulus={
        question.run && (
          <p
            role="img"
            aria-label={t('scale.labels.run', { names: question.run.map(pitchName).join(', ') })}
            className="rounded-2xl bg-superficie px-3 py-3 text-center text-2xl leading-9 font-extrabold md:rounded-3xl"
          >
            {runNames(question.run)}
          </p>
        )
      }
      tight={Boolean(grade)}
      answers={
        <>
          <PairsBoard
            key={current}
            cards={[]}
            names={[]}
            drawings={{
              cards: degrees
                ? degrees.map((d) => ({
                    label: t('scale.degree', { degree: d }),
                    content: (
                      <span className="text-2xl leading-8 font-extrabold">{t('scale.degree', { degree: d })}</span>
                    ),
                  }))
                : drawn(question.left),
              partners: drawn(question.right),
            }}
            disabled={game.pending !== undefined || paused}
            matches={matches}
            sounding={litEvent}
            onReady={(pairs) => {
              play();
              game.answer({ pairs });
            }}
          />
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
