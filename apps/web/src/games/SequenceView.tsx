import {
  type PublicHeardSequenceQuestion,
  type PublicNamesSequenceQuestion,
  type PublicStaffSequenceQuestion,
  missedNote,
} from '@clube/games';
import { midiOf, parsePitchedNote, pitchedNote, whiteKeyNote } from '@clube/theory';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PianoKeyboard, SoundButtons, Staff, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { letterName, wayName } from '../game-text/keyboard-text';
import { noteName as keyNoteName } from '../game-text/note-name';
import { sequenceFeedback } from '../game-text/write-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useHeardSounds } from './heard-sounds';
import { COUNT_DELAY, useStaffPlayer } from './staff-player';
import { runKeys } from './text-keyboard';
import { soundMs } from '../audio/sound-clock';

/** Monte a sequência: the names of the notes on the staff, in order. After the answer they all sound, each one lit. */
export function SequenceView({ question, ...props }: QuestionViewProps<'sequence'>) {
  // the places are empty again at every question
  const key = props.game.current;
  if ('heard' in question) return <HeardSequenceView key={key} {...props} question={question} />;
  if ('given' in question) return <NamesSequenceView key={key} {...props} question={question} />;
  return <SequenceQuestionView key={key} {...props} question={question} />;
}

/** The props of one of the three shapes of Monte a sequência. */
type ShapeProps<Q> = Omit<QuestionViewProps<'sequence'>, 'question'> & { question: Q };

/**
 * T2 v2.0 (A4): a melody heard from the given first name, rebuilt with the bank of the 7 names
 * (each usable again). It plays once to its end before the cards open, then as often as wanted;
 * the cards make no sound. After "Pronto" it plays again, lit key by key on a keyboard with the
 * names. A sound that failed only asks to play again: never a mistake.
 */
function HeardSequenceView({ question, game, paused, errorLine, frame }: ShapeProps<PublicHeardSequenceQuestion>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { cards, given, heard } = question;
  // one key per note, lit by its event's index: every event of an A4 melody is a pitched note
  const keys = heard.events.map((e) => midiOfPitch(e.pitch!));
  const sounds = useMemo(() => [heard], [heard]);
  // plays once to its end before the cards open; with the sound off nothing is heard (soundRequired)
  const { playing, litEvent, play, stop, waiting, soundLine } = useHeardSounds(sounds, {
    mustHear: true,
    soundRequired: question.soundRequired,
  });
  const lit = litEvent;
  const right = grade?.result.correctNames;
  const answered = grade && 'names' in grade.answer ? grade.answer.names : undefined;
  // after "Pronto", the melody again, lit on the keyboard
  const graded = Boolean(right);
  useEffect(() => {
    if (!graded) return;
    const timer = window.setTimeout(() => void play([0], true), soundMs(COUNT_DELAY * 1000));
    return () => window.clearTimeout(timer);
    // once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graded]);
  const locked = waiting && !grade;
  const board = useSequenceBoard({
    cards: cards.map(letterName),
    places: question.places - 1,
    fixed: letterName(given),
    reusable: true,
    disabled: locked || game.pending !== undefined || paused,
    answer: right?.slice(1).map(letterName),
    onReady: (order) => {
      stop();
      game.answer({ names: [given, ...order.map((card) => cards[card]!)] });
    },
  });
  const sequence = right?.map(letterName).join(', ') ?? '';
  const feedback = grade && right && answered && heardFeedback(resultOf(grade.result));
  function heardFeedback(result: ReturnType<typeof resultOf>) {
    const total = question.places - 1;
    const hits = right!.filter((name, i) => i > 0 && answered![i] === name).length;
    if (result === 'correct') return { title: t('staff.correct'), line: t('sequence.heardRight', { sequence }) };
    return {
      title: result === 'partial' ? t('sequence.namesPartial', { count: hits, total }) : t('sequence.seeOrder'),
      line: t('sequence.heardLine', { sequence }),
    };
  }
  return (
    <RoundTemplate
      {...frame}
      question={t('sequence.heardQuestion', { note: letterName(given) })}
      questionHint={grade ? undefined : t('sequence.heardHint', { note: letterName(given) })}
      tight={Boolean(grade)}
      stimulus={
        <div className="flex flex-col gap-3">
          {grade ? (
            <PianoKeyboard
              view={{ ...melodyKeysView(keys), lit: lit === undefined ? keys : [keys[lit]!] }}
              label={t('listen.heardKeys')}
              noteName={(n) => keyNoteName(n.note)}
              fit
            />
          ) : (
            <>
              <SoundButtons count={1} playing={playing} onPlay={() => void play([0])} />
              {soundLine}
            </>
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
            onListen={() => void play([0], true)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** MIDI number of "A4". */
const midiOfPitch = (pitch: string) => midiOf(parsePitchedNote(pitch));

/** The keys of a melody on a keyboard with names: from the Dó of its lowest octave, 8 white keys or more. */
function melodyKeysView(keys: readonly number[]) {
  const octave = Math.floor(Math.min(...keys) / 12) - 1;
  const top = whiteKeyNote(Math.max(...keys))!;
  const whites = (top.octave - octave) * 7 + 'CDEFGAB'.indexOf(top.note.letter) + 1;
  return { first: pitchedNote('C', octave), whiteKeys: Math.max(8, whites), labels: true, lit: [] as number[] };
}

/**
 * T2 v2.0 (V5): names only, no staff. The first name is given and fixed; the student puts the
 * others in order, the way said. Nothing sounds before "Pronto": then the right run sounds, lit
 * one by one on a keyboard with the names.
 */
function NamesSequenceView({ question, game, paused, errorLine, frame }: ShapeProps<PublicNamesSequenceQuestion>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { cards, given, direction } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const right = grade?.result.correctNames;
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
    places: question.places - 1,
    fixed: letterName(given),
    disabled: game.pending !== undefined || paused,
    answer: right?.slice(1).map(letterName),
    onReady: (order) => game.answer({ names: [given, ...order.map((card) => cards[card]!)] }),
  });
  const way = wayName(t, direction);
  const count = question.places;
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

function SequenceQuestionView({ question, game, paused, errorLine, frame }: ShapeProps<PublicStaffSequenceQuestion>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { notes, cards, clefSign: clef = 'treble' } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const play = () => void playStaffNotes(notes);
  const right = grade?.result.correctNames;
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
