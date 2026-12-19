import { type Sound, missedNote } from '@clube/games';
import { type Letter, midiOf, parsePitchedNote, pitchedNote, whiteKeyNote } from '@clube/theory';
import { useEffect, useRef, useState } from 'react';
import { playSound, preloadSounds, stopSounds } from '../audio/sounds';
import { useTranslation } from 'react-i18next';
import { PianoKeyboard, SoundButtons, Staff, useSequenceBoard } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { letterName, wayName } from '../game-text/keyboard-text';
import { noteName as keyNoteName } from '../game-text/treble-reading-text';
import { sequenceFeedback } from '../game-text/write-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { COUNT_DELAY, useStaffPlayer } from './staff-player';
import { runKeys } from './text-keyboard';

/** Monte a sequência: the names of the notes on the staff, in order. After the answer they all sound, each one lit. */
export function SequenceView(props: QuestionViewProps<'sequence'>) {
  // the places are empty again at every question
  if (props.question.heard) return <HeardSequenceView key={props.game.current} {...props} />;
  if (props.question.given !== undefined) return <NamesSequenceView key={props.game.current} {...props} />;
  return <SequenceQuestionView key={props.game.current} {...props} />;
}

/**
 * T2 v2.0 (A4): a melody heard from the given first name, rebuilt with the bank of the 7 names
 * (each usable again). It plays once to its end before the cards open, then as often as wanted;
 * the cards make no sound. After "Pronto" it plays again, lit key by key on a keyboard with the
 * names. A sound that failed only asks to play again: never a mistake.
 */
function HeardSequenceView({ question, game, paused, errorLine, frame }: QuestionViewProps<'sequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { cards, given = 'C' } = question;
  const heard = question.heard as Sound;
  const keys = heard.events.map((e) => midiOfPitch(e.pitch!));
  const [state, setState] = useState<'playing' | 'heard' | 'failed' | 'waiting'>('waiting');
  const [lit, setLit] = useState<number | undefined>();
  const token = useRef(0);
  const play = async (light = false) => {
    const mine = ++token.current;
    await stopSounds().catch(() => undefined);
    setState((s) => (s === 'heard' ? s : 'playing'));
    let failed = false;
    await playSound(heard, light ? (e) => mine === token.current && setLit(e) : undefined).catch(() => {
      failed = true;
    });
    if (mine !== token.current) return;
    setLit(undefined);
    setState((s) => (s === 'heard' ? s : failed ? 'failed' : 'heard'));
  };
  useEffect(() => {
    let alive = true;
    void preloadSounds([heard])
      .catch(() => undefined)
      .then(() => alive && void play());
    const mine = token;
    return () => {
      alive = false;
      mine.current++;
      void stopSounds().catch(() => undefined);
    };
    // once per question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const right = grade?.result.correctNames as readonly Letter[] | undefined;
  const answered = grade && 'names' in grade.answer ? grade.answer.names : undefined;
  // after "Pronto", the melody again, lit on the keyboard
  const graded = Boolean(right);
  useEffect(() => {
    if (!graded) return;
    const timer = window.setTimeout(() => void play(true), COUNT_DELAY * 1000);
    return () => window.clearTimeout(timer);
    // once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graded]);
  const locked = state !== 'heard' && !grade;
  const board = useSequenceBoard({
    cards: cards.map(letterName),
    places: question.notes.length - 1,
    fixed: letterName(given),
    reusable: true,
    disabled: locked || game.pending !== undefined || paused,
    answer: right?.slice(1).map(letterName),
    onReady: (order) => {
      token.current++;
      void stopSounds().catch(() => undefined);
      game.answer({ names: [given, ...order.map((card) => cards[card]!)] });
    },
  });
  const sequence = right?.map(letterName).join(', ') ?? '';
  const feedback = grade && right && answered && heardFeedback(resultOf(grade.result));
  function heardFeedback(result: ReturnType<typeof resultOf>) {
    const total = question.notes.length - 1;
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
              <SoundButtons count={1} playing={state === 'playing' ? 0 : undefined} onPlay={() => void play()} />
              {state === 'failed' ? (
                <p role="alert" className="text-center text-lg">
                  {t('listen.soundFailed')}
                </p>
              ) : (
                locked && <p className="text-center text-lg">{t('listen.hearToTheEnd')}</p>
              )}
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
            onListen={() => void play(true)}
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
