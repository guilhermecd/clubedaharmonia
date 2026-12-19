import { missedNote } from '@clube/games';
import type { Letter } from '@clube/theory';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PianoKeyboard, Staff, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { letterName, wayName } from '../game-text/keyboard-text';
import { sequenceFeedback } from '../game-text/write-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';
import { runKeys } from './text-keyboard';

/** Monte a sequência: the names of the notes on the staff, in order. After the answer they all sound, each one lit. */
export function SequenceView(props: QuestionViewProps<'sequence'>) {
  // the places are empty again at every question
  if (props.question.given !== undefined) return <NamesSequenceView key={props.game.current} {...props} />;
  return <SequenceQuestionView key={props.game.current} {...props} />;
}

/**
 * T2 v2.0 (V5): names only, no staff. The first name is given and fixed; the student puts the
 * others in order, the way said. Nothing sounds before "Pronto": then the right run sounds, lit
 * one by one on a keyboard with the names.
 */
function NamesSequenceView({ question, game, paused, errorLine, frame }: QuestionViewProps<'sequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { cards, given = 'C', direction = 'up' } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const right = grade?.result.correctNames as readonly Letter[] | undefined;
  const answered = grade && 'names' in grade.answer ? grade.answer.names : undefined;
  const run = right ? runKeys(right, direction) : undefined;
  const play = () => run && void playStaffNotes(run.notes);
  // the run sounds once, when the answer is graded
  const graded = Boolean(right);
  useEffect(() => {
    if (graded) play();
    // once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graded]);
  const board = useSequenceBoard({
    cards: cards.map(letterName),
    places: question.notes.length - 1,
    fixed: letterName(given),
    disabled: game.pending !== undefined || paused,
    answer: right?.slice(1).map(letterName),
    onReady: (order) => game.answer({ names: [given, ...order.map((card) => cards[card]!)] }),
  });
  const way = wayName(t, direction);
  const count = question.notes.length;
  const feedback = grade && right && answered && namesFeedback(resultOf(grade.result));
  function namesFeedback(result: ReturnType<typeof resultOf>) {
    const total = count - 1;
    const hits = right!.filter((name, i) => i > 0 && answered![i] === name).length;
    if (result === 'correct') return { title: t('staff.correct'), line: t('sequence.namesRight', { count, way }) };
    return {
      title: result === 'partial' ? t('sequence.namesPartial', { count: hits, total }) : t('sequence.seeOrder'),
      line: t('sequence.namesLine', { way, sequence: right!.map(letterName).join(', ') }),
    };
  }
  return (
    <RoundTemplate
      {...frame}
      question={t('sequence.namesQuestion', { note: letterName(given), way })}
      questionHint={grade ? undefined : t('sequence.namesHint', { count, note: letterName(given) })}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          {run && (
            <PianoKeyboard
              view={{ ...run.view, lit: litEvent === undefined ? run.keys : [run.keys[litEvent]!] }}
              label={t('names.runKeys')}
              noteName={(n) => letterName(n.note.letter)}
              fit
            />
          )}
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
        feedback &&
        grade && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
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

function SequenceQuestionView({ question, game, paused, errorLine, frame }: QuestionViewProps<'sequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { notes, cards, clefSign: clef = 'treble' } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const play = () => void playStaffNotes(notes);
  const right = grade?.result.correctNames as typeof cards | undefined;
  const given = grade && 'names' in grade.answer ? grade.answer.names : undefined;
  const board = useSequenceBoard({
    cards: cards.map(letterName),
    places: notes.length,
    reusable: question.reusableCards ?? false,
    disabled: game.pending !== undefined || paused,
    answer: right?.map(letterName),
    onReady: (order) => {
      play();
      game.answer({ names: order.map((card) => cards[card]!) });
    },
  });
  const feedback =
    grade &&
    right &&
    given &&
    sequenceFeedback(
      t,
      question,
      { given, missed: missedNote(right, { names: given }), right },
      resultOf(grade.result),
    );
  const tone = (i: number) => {
    if (litEvent !== undefined) return i === litEvent ? 'lit' : 'faded';
    return right && given?.[i] === right[i] ? 'correct' : undefined;
  };
  return (
    <RoundTemplate
      {...frame}
      question={t('sequence.question')}
      questionHint={grade ? undefined : t(question.reusableCards ? 'sequence.hintBank' : 'sequence.hint')}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          <Staff
            notes={notes.map((note, i) => ({ note, tone: tone(i) }))}
            clef={clef}
            label={t('sequence.staffLabel', { count: notes.length, clef: clefName(t, clef) })}
          />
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
        feedback &&
        grade && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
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
