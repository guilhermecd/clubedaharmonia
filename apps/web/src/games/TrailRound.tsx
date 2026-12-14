import {
  type FindPrompt,
  type Instrument,
  type KeyAnswer,
  type KeyAsk,
  type KeyboardView,
  type ListenOption,
  type ListenPrompt,
  type Sound,
  type NameStimulus,
  type PublicQuestion,
  type StaffAnswer,
  type StaffTextAsk,
  type TrailAnswer,
  findSubstage,
} from '@clube/games';
import { type Letter, type PitchedNote, midiOf, pitchedNote, toScientificPitch, whiteKeyNote } from '@clube/theory';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type AnswerResultDto, type TrailQuestionDto, useSubmitAnswer } from '../api/generated';
import { playKey, playNote, preloadPiano } from '../audio/piano';
import { playSound, preloadSounds, stopSounds } from '../audio/sounds';
import { Alert, Button, Icon } from '../components/atoms';
import {
  AnswerGrid,
  ContourDrawing,
  type KeyMark,
  PianoKeyboard,
  RoundBar,
  SoundButtons,
  Staff,
  type StaffNote,
  WayArrows,
} from '../components/molecules';
import { ExitDialog, Feedback, type Mistake } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  findFeedback,
  findMistake,
  findPromptText,
  gapText,
  keyAnswerText,
  keyChoiceFeedback,
  keyChoiceMistake,
  keyChoiceText,
  keysAsked,
  letterName,
  nameFeedback,
  nameQuestionText,
  noteToTap,
} from '../game-text/keyboard-text';
import { listenFeedback, listenQuestionText, optionLabel } from '../game-text/listen-text';
import {
  countFromSol,
  noteOfStaffText,
  pitchedFrom,
  staffAnswerText,
  staffNameFeedback,
  staffNoteName,
  staffTextFeedback,
  staffTextQuestion,
} from '../game-text/staff-game-text';
import { gameName, substageTitle } from '../game-text/trail-text';
import { noteName } from '../game-text/treble-reading-text';
import { useRound } from '../hooks';
import type { RoundEnd } from './round-end';

const keyboardView = (k: NonNullable<TrailQuestionDto['keyboard']>): KeyboardView => ({
  first: pitchedFrom(k.first),
  whiteKeys: k.whiteKeys,
  labels: k.labels,
  lit: k.lit,
});

/** The API's question (one shape with optional fields) as the game rules' types. */
export function toQuestion(q: TrailQuestionDto): PublicQuestion {
  if (q.kind === 'listen') {
    return {
      kind: 'listen',
      index: q.index,
      prompt: q.ask as ListenPrompt,
      sounds: (q.sounds ?? []) as Sound[],
      options: (q.answers ?? []).map((o): ListenOption =>
        o.kind === 'contour'
          ? { kind: 'contour', value: o.heights ?? [] }
          : o.kind === 'names'
            ? { kind: 'names', value: (o.letters ?? []) as Letter[] }
            : o.kind === 'staff'
              ? { kind: 'staff', value: (o.notes ?? []).map(pitchedFrom) }
              : ({ kind: o.kind, value: o.value } as ListenOption),
      ),
      ...(q.instrument ? { instrument: q.instrument as Instrument } : {}),
      ...(q.startLetter ? { startLetter: q.startLetter as Letter } : {}),
      ...(q.melodyKeys ? { melodyKeys: q.melodyKeys } : {}),
    };
  }
  if (q.kind === 'staffText') {
    return {
      kind: 'staffText',
      index: q.index,
      ask: q.ask as StaffTextAsk,
      clef: q.clef ?? true,
      notes: (q.notes ?? []).map(pitchedFrom),
      ...(q.place ? { place: q.place as StaffAnswer } : {}),
      ...(q.letter ? { letter: q.letter as Letter } : {}),
      options: (q.choices ?? []) as StaffAnswer[],
    };
  }
  if (q.kind === 'keyChoice') {
    return {
      kind: 'keyChoice',
      index: q.index,
      ask: q.ask as KeyAsk,
      keyboard: keyboardView(q.keyboard!),
      ...(q.letter ? { letter: q.letter as Letter } : {}),
      options: (q.choices ?? []) as KeyAnswer[],
    };
  }
  const options = (q.options ?? []).map((o) => o.letter as Letter);
  if (q.kind === 'staff') return { kind: 'staff', index: q.index, note: pitchedFrom(q.note!), options };
  if (q.kind === 'find') {
    return {
      kind: 'find',
      index: q.index,
      keyboard: keyboardView(q.keyboard!),
      prompt: q.prompt?.note
        ? { type: 'staff', note: pitchedFrom(q.prompt.note) }
        : q.prompt?.notes
          ? {
              type: 'staffPair',
              notes: q.prompt.notes.map(pitchedFrom),
              direction: q.prompt.direction as 'up' | 'down',
            }
          : (q.prompt as unknown as FindPrompt),
      taps: q.taps ?? 1,
    };
  }
  const st = q.stimulus!;
  const stimulus: NameStimulus =
    st.type === 'key'
      ? { type: 'key', keyboard: keyboardView(st.keyboard!) }
      : st.type === 'gap'
        ? { type: 'gap', sequence: (st.sequence ?? []).map((l) => (l ? (l as Letter) : null)) }
        : st.type === 'between'
          ? { type: 'between', low: st.low as Letter, high: st.high as Letter }
          : { type: st.type as 'after' | 'before', letter: st.letter as Letter };
  return { kind: 'name', index: q.index, stimulus, options };
}

/** "Toque o Sol": the name of the note asked for in dark orange (`destaque-texto`). */
function highlightNote(title: string, letter: Letter): ReactNode {
  const name = letterName(letter);
  const at = title.indexOf(name);
  if (at < 0) return title;
  // "Dós" keeps its plural ending inside the color
  const end = title.slice(at + name.length).search(/[^\p{L}]|$/u) + at + name.length;
  return (
    <>
      {title.slice(0, at)}
      <span className="text-destaque-texto">{title.slice(at, end)}</span>
      {title.slice(end)}
    </>
  );
}

/** Seconds between the sounds that play on their own ("meio segundo entre eles"). */
const SOUND_GAP = 0.5;

/** Seconds between the notes of the staff that light one by one, and before they start. */
const COUNT_STEP = 0.5;
const COUNT_DELAY = 0.9;

/** One octave and a key, to show the names of a text question on the keyboard after the answer. */
const TEXT_KEYBOARD: KeyboardView = { first: pitchedNote('C', 4), whiteKeys: 8, labels: true, lit: [] };
/** The same from the Fá, when the answer of "Que nota mora entre…" is the Si or the Dó. */
const TEXT_KEYBOARD_ROUND: KeyboardView = { ...TEXT_KEYBOARD, first: pitchedNote('F', 4) };

/**
 * The keyboard shown after a text question: the given notes (lit) and the answer (✓). Si → Dó
 * goes to the next Dó; a gap has only the answer.
 */
function textAnswerKeys(stimulus: NameStimulus, right: Letter): { view: KeyboardView; answer: number } {
  const key = (letter: Letter, octave: number) => midiOf(pitchedNote(letter, octave));
  const shown = (answer: number, lit: number[], view = TEXT_KEYBOARD) => ({ view: { ...view, lit }, answer });
  switch (stimulus.type) {
    case 'after':
      return shown(key(right, right === 'C' ? 5 : 4), [key(stimulus.letter, 4)]);
    case 'before':
      return shown(key(right, 4), [key(stimulus.letter, stimulus.letter === 'C' ? 5 : 4)]);
    case 'between': {
      if (right !== 'B' && right !== 'C') return shown(key(right, 4), [key(stimulus.low, 4), key(stimulus.high, 4)]);
      const up = (letter: Letter) => key(letter, 'CDE'.includes(letter) ? 5 : 4);
      return shown(up(right), [up(stimulus.low), up(stimulus.high)], TEXT_KEYBOARD_ROUND);
    }
    default:
      return shown(key(right, 4), []);
  }
}

/**
 * A round of the trail, whatever the part asks: a note on the staff, a lit key or a text
 * with 4 names (Relâmpago), or a keyboard to tap (Ache no instrumento). A review part mixes
 * them in the same round. The API opens the round and grades each answer; this screen
 * explains the grade. Every key tapped sounds.
 */
export function TrailRound({
  open,
  note,
  stageLabel,
  substage,
  exitTo,
  renderEnd,
}: {
  open: () => Promise<{ sessionId: string; questions: (TrailQuestionDto & { substage?: string })[] }>;
  /** A small line above the question ("Modo professor..."). */
  note?: string;
  stageLabel: string;
  /** The trail part played; mixed rounds (practice, challenge, review) say it per question. */
  substage?: string;
  exitTo: string;
  renderEnd: (end: RoundEnd) => ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const submit = useSubmitAnswer();
  const [exitOpen, setExitOpen] = useState(false);
  // keys tapped on the question on screen, before the answer is sent
  const [taps, setTaps] = useState<{ question: number; keys: number[] }>({ question: -1, keys: [] });
  // the part of each question (mixed rounds), to tell sound errors by part
  const [parts, setParts] = useState<(string | undefined)[]>([]);
  const game = useRound<PublicQuestion, TrailAnswer, AnswerResultDto>({
    open: async () => {
      preloadPiano();
      const opened = await open();
      setParts(opened.questions.map((q) => q.substage));
      return { sessionId: opened.sessionId, questions: opened.questions.map(toQuestion) };
    },
    submit: ({ sessionId, position, answer, timeMs }) =>
      submit.mutateAsync({
        sessionId,
        data: 'keys' in answer ? { position, keys: [...answer.keys], timeMs } : { position, ...answer, timeMs },
      }),
  });
  const { round, question, grade, current } = game;
  const tapped = taps.question === current ? taps.keys : [];

  // Relâmpago with a lit key: the key sounds when the question shows up. Browsers block sound
  // before the first tap, so the 1st question stays silent (the "Ouvir" of the feedback plays it).
  const litToPlay =
    question?.kind === 'name' && question.stimulus.type === 'key'
      ? question.stimulus.keyboard.lit[0]
      : question?.kind === 'keyChoice' && question.ask === 'isKey'
        ? question.keyboard.lit[0]
        : undefined;
  useEffect(() => {
    if (litToPlay === undefined) return;
    const activated = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (activated ?? current > 0) void playKey(litToPlay);
  }, [litToPlay, current]);

  // Ouça e responda: the sounds play on their own once, half a second apart; any can play again
  const [playing, setPlaying] = useState<number | undefined>();
  // after the answer, the note sounding now: it lights on the keyboard (T2.7) or on the staff (T3)
  const [litEvent, setLitEvent] = useState<number | undefined>();
  const playToken = useRef(0);
  const listenSounds = question?.kind === 'listen' ? question.sounds : undefined;
  const play = async (indexes: readonly number[], light = false) => {
    if (!listenSounds) return;
    const token = ++playToken.current;
    await stopSounds().catch(() => undefined);
    for (const [n, i] of indexes.entries()) {
      if (n > 0) await new Promise((r) => window.setTimeout(r, SOUND_GAP * 1000));
      // answered, moved on or left meanwhile: nothing else plays
      if (token !== playToken.current) return;
      setPlaying(i);
      await playSound(listenSounds[i]!, light ? (e) => token === playToken.current && setLitEvent(e) : undefined).catch(
        () => undefined,
      );
    }
    if (token === playToken.current) {
      setPlaying(undefined);
      setLitEvent(undefined);
    }
  };
  // notes of the staff, one after the other, each lit while it sounds
  const playStaffNotes = async (notes: readonly PitchedNote[]) => {
    const token = ++playToken.current;
    await stopSounds().catch(() => undefined);
    const events = notes.map((n, i) => ({
      at: i * COUNT_STEP,
      duration: COUNT_STEP * 0.95,
      gain: 0.8,
      pitch: toScientificPitch(n),
      instrument: 'piano' as const,
    }));
    await playSound({ events }, (e) => token === playToken.current && setLitEvent(e)).catch(() => undefined);
    if (token === playToken.current) setLitEvent(undefined);
  };
  useEffect(() => {
    if (!listenSounds) return;
    let alive = true;
    void preloadSounds(listenSounds)
      .catch(() => undefined)
      .then(() => {
        if (alive) void play(listenSounds.map((_, i) => i));
      });
    const token = playToken;
    return () => {
      alive = false;
      token.current++;
      setPlaying(undefined);
      setLitEvent(undefined);
      void stopSounds().catch(() => undefined);
    };
    // play once per question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listenSounds]);

  // after a mistake on the staff: count from the Sol to the note (T3.3 to T3.5), or hear the
  // melody again (T3.7), with the notes lighting one by one
  const wrong = grade ? !grade.result.isCorrect : false;
  const pathToCount = question?.kind === 'staff' ? countFromSol(question.note) : [];
  const replayOnMistake =
    pathToCount.length > 0 || (question?.kind === 'listen' && question.options[0]?.kind === 'staff');
  useEffect(() => {
    if (!wrong || !replayOnMistake) return;
    const timer = window.setTimeout(
      () => void (pathToCount.length > 0 ? playStaffNotes(pathToCount) : play([0], true)),
      COUNT_DELAY * 1000,
    );
    const token = playToken;
    return () => {
      window.clearTimeout(timer);
      token.current++;
      setLitEvent(undefined);
      void stopSounds().catch(() => undefined);
    };
    // once per mistake
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrong, replayOnMistake, current]);

  const exit = () => {
    if (game.graded.length === 0) void navigate(exitTo);
    else setExitOpen(true);
  };

  /** Words of an option answer: a note name, or "2ª linha". */
  const optionWords = (q: PublicQuestion, index: number) => {
    if (q.kind === 'find' || q.kind === 'listen') return undefined;
    if (q.kind === 'staffText') return q.options[index] && staffAnswerText(t, q.options[index]);
    if (q.kind === 'keyChoice') return q.options[index] && keyAnswerText(t, q.options[index]);
    return q.options[index] && letterName(q.options[index]);
  };

  if (game.finished && round) {
    const mistakes: Mistake[] = game.graded.flatMap((g, i) => {
      if (g.result.isCorrect) return [];
      const q = round.questions[i]!;
      if (q.kind === 'find' && 'keys' in g.answer) {
        return [findMistake(t, q.prompt, g.answer.keys, g.result.correctKeys ?? [])];
      }
      if (q.kind === 'listen' && 'optionIndex' in g.answer) {
        const right = q.options[g.result.correctIndex ?? -1];
        const chosen = q.options[g.answer.optionIndex];
        const part = parts[i] ?? substage;
        const subject = part ? substageTitle(t, part) : listenQuestionText(t, q).title;
        return right && chosen ? [{ right: optionLabel(t, right), chosen: optionLabel(t, chosen), subject }] : [];
      }
      const rightAt = g.result.correctIndex ?? -1;
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      if (q.kind === 'keyChoice') return [keyChoiceMistake(t, q, q.options[rightAt]!, q.options[chosenAt]!)];
      const chosen = optionWords(q, chosenAt);
      const right = optionWords(q, rightAt);
      if (!right || !chosen) return [];
      if (q.kind !== 'staffText') return [{ right, chosen }];
      // "Nota 2" is a note with a name; "Esta nota é o Mi?": the name of the note shown
      const name = noteName(noteOfStaffText(q, rightAt).note);
      if (q.ask === 'whichNote') return [{ right: name, chosen: noteName(noteOfStaffText(q, chosenAt).note) }];
      if (q.ask === 'isNote' || q.ask === 'isG') {
        // "Esta nota é o Mi?" — "Sim" means the student took it for a Mi
        const asked = noteName({ letter: q.letter ?? 'G', accidental: 0 });
        return [{ right: name, chosen: q.options[chosenAt] === 'yes' ? asked : t('keyChoice.otherNote') }];
      }
      // "Nota 2" and "Linha" say nothing alone: grouped by part, like the sounds
      const part = parts[i] ?? substage;
      return [{ right, chosen, ...(part ? { subject: substageTitle(t, part) } : {}) }];
    });
    return renderEnd({
      correct: game.correctCount,
      total: round.questions.length,
      results: game.results,
      mistakes,
      last: game.lastResult,
      restart: game.restart,
    });
  }

  if (!question) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        {game.loadError ? (
          <>
            <Alert>{t('round.loadError')}</Alert>
            <Button variant="accent" onClick={game.restart}>
              {t('round.tryAgain')}
            </Button>
            <Button variant="ghost" onClick={() => void navigate(exitTo)}>
              {t('round.back')}
            </Button>
          </>
        ) : (
          <p className="text-lg text-texto-secundario">{t('round.loading')}</p>
        )}
      </main>
    );
  }

  // the game of the part, the same in the whole round; a review part mixes games
  const part = parts[current] ?? substage;
  const partGame = part ? findSubstage(part)?.substage.game : undefined;
  const kindGame = question.kind === 'find' || question.kind === 'listen' ? question.kind : 'lightning';
  const bar = (
    <RoundBar
      title={gameName(t, partGame && partGame !== 'mixed' ? partGame : kindGame)}
      results={game.results}
      current={current}
      total={round?.questions.length ?? 0}
      onExit={exit}
    />
  );
  const errorLine = game.gradeError && (
    <p role="alert" className="mt-3 text-center text-base leading-6 font-semibold text-texto">
      {t('round.gradeError')}
    </p>
  );
  const dialog = exitOpen && (
    <ExitDialog answered={game.graded.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(exitTo)} />
  );
  const feedbackPanel = (text: { title: string; line: string }, onListen: () => void) =>
    grade && (
      <Feedback
        key={current}
        result={
          (grade.result.result as 'correct' | 'partial' | 'wrong' | undefined) ??
          (grade.result.isCorrect ? 'correct' : 'wrong')
        }
        title={text.title}
        line={text.line}
        onListen={onListen}
        onContinue={game.next}
      />
    );

  // ---- Ache no instrumento: tap the keyboard
  if (question.kind === 'find') {
    const prompt = findPromptText(t, question.prompt, question.taps);
    const tap = (midi: number) => {
      void playKey(midi);
      if (grade || game.pending !== undefined || tapped.includes(midi)) return;
      const keys = [...tapped, midi];
      setTaps({ question: current, keys });
      if (keys.length === question.taps) game.answer({ keys });
    };
    const answeredKeys = grade && 'keys' in grade.answer ? grade.answer.keys : tapped;
    const marks: Record<number, KeyMark> = {};
    for (const key of answeredKeys) marks[key] = 'chosen';
    if (grade) {
      const partial = grade.result.result === 'partial';
      for (const key of answeredKeys) marks[key] = 'wrong';
      for (const key of grade.result.correctKeys ?? []) {
        marks[key] = partial && !answeredKeys.includes(key) ? 'missed' : 'correct';
      }
    }
    const left = question.taps - tapped.length;
    // T3.6: the note to read; after a mistake, the note tapped next to it, in grey
    const staffNote = noteToTap(question.prompt);
    const pair = question.prompt.type === 'staffPair' ? question.prompt.notes : undefined;
    const tappedNote = wrong && staffNote ? whiteKeyNote(answeredKeys[0]!) : undefined;
    const staffNotes: StaffNote[] = !staffNote
      ? []
      : tappedNote
        ? [
            { note: staffNote, label: t('staff.asked') },
            { note: tappedNote, tone: 'tapped', label: t('staff.tapped') },
          ]
        : (pair ?? [staffNote]).map((n) => ({
            note: n,
            tone: grade?.result.isCorrect && n === staffNote ? 'correct' : undefined,
          }));
    return (
      <RoundTemplate
        bar={bar}
        note={note}
        stageLabel={stageLabel}
        question={'letter' in question.prompt ? highlightNote(prompt.title, question.prompt.letter) : prompt.title}
        stimulus={
          staffNote && (
            <Staff
              notes={staffNotes}
              label={
                tappedNote
                  ? t('staff.askedAndTapped')
                  : pair
                    ? t('staff.twoNotesLabel')
                    : grade
                      ? t('lightning.staffLabelAnswered', { note: staffNoteName(t, staffNote) })
                      : t('lightning.staffLabel')
              }
            />
          )
        }
        wideAnswers={question.keyboard.whiteKeys > 7}
        tight={Boolean(staffNote && grade)}
        questionHint={
          question.taps > 1 && !grade && tapped.length > 0 ? t('find.tapsLeft', { count: left }) : prompt.hint
        }
        answers={
          <>
            <p
              className={`text-base leading-6 font-semibold text-texto-secundario ${staffNote && grade ? 'max-md:hidden' : ''}`}
            >
              {question.keyboard.labels ? t('keyboard.sounds') : t('keyboard.soundsNoNames')}
            </p>
            <PianoKeyboard
              key={current}
              view={question.keyboard}
              marks={marks}
              onTap={tap}
              disabled={Boolean(grade) || game.pending !== undefined || exitOpen}
              fit={Boolean(grade)}
              reveal={staffNote && midiOf(staffNote)}
              noteName={(n) => noteName(n.note)}
            />
            {errorLine}
          </>
        }
        dialog={dialog}
        feedback={
          grade &&
          feedbackPanel(
            findFeedback(
              t,
              question.prompt,
              answeredKeys,
              (grade.result.result as 'correct' | 'partial' | 'wrong' | undefined) ?? 'wrong',
              grade.result.correctKeys ?? [],
            ),
            () => void playKey(grade.result.correctKeys?.[0] ?? answeredKeys[0]!),
          )
        }
      />
    );
  }

  // ---- Ouça e responda: 1 to 3 sounds and the answers
  if (question.kind === 'listen') {
    const text = listenQuestionText(t, question);
    const labels = question.options.map((o, i) =>
      o.kind === 'staff' ? `${t('listen.staffOption', { number: i + 1 })}: ${optionLabel(t, o)}` : optionLabel(t, o),
    );
    const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
    const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
    const right = grade ? question.options[grade.result.correctIndex ?? 0] : undefined;
    const kinds = new Set(question.options.map((o) => o.kind));
    const melodyKeys = question.melodyKeys;
    const replayLit = () => void play([0], true);
    // T3.7 level 2: the first note heard is the Dó central, which is not on the staff
    const litOnStaff = litEvent === undefined ? undefined : question.prompt === 'staffNote' ? litEvent - 1 : litEvent;
    const replayAll = () => void play(question.sounds.map((_, i) => i));
    const feedbackText =
      grade && right && chosenAt !== undefined
        ? listenFeedback(t, question, right, question.options[chosenAt]!, grade.result.isCorrect)
        : undefined;
    // T2.7: after a mistake, the melody plays again with its keys lighting up
    const showKeys = Boolean(grade && !grade.result.isCorrect && melodyKeys);
    return (
      <RoundTemplate
        bar={bar}
        note={note}
        stageLabel={stageLabel}
        question={text.title}
        questionHint={text.hint}
        stimulus={
          showKeys && melodyKeys ? (
            <PianoKeyboard
              view={{ ...TEXT_KEYBOARD, lit: litEvent !== undefined ? [melodyKeys[litEvent]!] : [] }}
              marks={{}}
              label={t('listen.melodyKeys')}
              noteName={(n) => noteName(n.note)}
            />
          ) : (
            <SoundButtons count={question.sounds.length} playing={playing} onPlay={(i) => void play([i])} />
          )
        }
        answers={
          <>
            <AnswerGrid
              key={current}
              options={labels}
              correctIndex={grade?.result.correctIndex}
              chosenIndex={chosenAt}
              pendingIndex={pendingAt}
              onChoose={(index) => {
                playToken.current++;
                void stopSounds();
                setPlaying(undefined);
                game.answer({ optionIndex: index });
              }}
              keyboard={!exitOpen}
              columns={kinds.has('names') ? 1 : question.options.length === 3 && !kinds.has('instrument') ? 3 : 2}
              compact={labels.some((l) => l.length > 8) || kinds.has('instrument')}
              plain={kinds.has('staff')}
              renderOption={
                kinds.has('instrument') || kinds.has('contour') || kinds.has('staff') || kinds.has('arrow')
                  ? (i) => {
                      const o = question.options[i]!;
                      if (o.kind === 'staff') {
                        const lit = grade && i === grade.result.correctIndex ? litOnStaff : undefined;
                        return (
                          <span className="flex w-full flex-col items-center gap-1" aria-hidden="true">
                            <Staff
                              option
                              label=""
                              notes={o.value.map((note, n) => ({
                                note,
                                tone: lit === undefined || lit === n ? 'plain' : 'faded',
                              }))}
                            />
                            <span className="flex items-center gap-1 text-lg leading-6">
                              {grade && i === grade.result.correctIndex && <Icon name="check" size={20} />}
                              {grade && i === chosenAt && !grade.result.isCorrect && <Icon name="cross" size={20} />}
                              {t('listen.staffOption', { number: i + 1 })}
                            </span>
                          </span>
                        );
                      }
                      if (o.kind === 'arrow')
                        return (
                          <WayArrows way={o.value} label={labels[i]!} compact={Boolean(grade) && labels.length > 3} />
                        );
                      if (o.kind === 'contour') return <ContourDrawing heights={o.value} label={labels[i]!} />;
                      if (o.kind === 'instrument') {
                        return (
                          <span className="flex flex-col items-center gap-1" aria-hidden="true">
                            <Icon name={o.value} size={36} />
                            {labels[i]}
                          </span>
                        );
                      }
                      return undefined;
                    }
                  : undefined
              }
            />
            {errorLine}
          </>
        }
        answersHint={t('round.shortcutsHint')}
        dialog={dialog}
        feedback={
          grade &&
          feedbackText && (
            // JSX, not feedbackPanel(): the listen button reaches a ref, so it is only passed, never run here
            <Feedback
              key={current}
              result={grade.result.isCorrect ? 'correct' : 'wrong'}
              title={feedbackText.title}
              line={feedbackText.line}
              onListen={showKeys || kinds.has('staff') ? replayLit : replayAll}
              onContinue={game.next}
            />
          )
        }
      />
    );
  }

  // ---- Relâmpago: 4 names, under a staff, a lit key or a text
  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  /** One note, or the two of T3.2 in order, lighting as they sound. */
  const playShown = (notes: readonly PitchedNote[]) => (notes.length > 1 ? playStaffNotes(notes) : playNote(notes[0]!));
  const choose = (index: number) => {
    if (!grade && game.pending === undefined) {
      // "Toda tecla tocada soa": choosing Tecla 2 plays it
      if (question.kind === 'keyChoice' && question.ask === 'whichKey') void playKey(question.keyboard.lit[index]!);
      if (question.kind === 'staff') void playNote(question.note);
      if (question.kind === 'staffText') void playShown(question.notes);
    }
    game.answer({ optionIndex: index });
  };

  const answerWords = question.options.map((_, i) => optionWords(question, i) ?? '');
  let title: ReactNode;
  let stimulus: ReactNode;
  let feedbackText: { title: string; line: string } | undefined;
  let listen: () => void = () => {};
  if (question.kind === 'staff') {
    const { note } = question;
    title = t('lightning.questionTrebleReading');
    // after a mistake, the notes from the Sol to this one, lighting one by one
    const counting = wrong && pathToCount.length > 0;
    const notes: StaffNote[] = counting
      ? pathToCount.map((n, i) => ({
          note: n,
          tone: litEvent === i ? 'lit' : i === pathToCount.length - 1 ? 'correct' : 'plain',
        }))
      : [{ note, tone: grade?.result.isCorrect ? 'correct' : undefined }];
    const name = staffNoteName(t, note);
    stimulus = (
      <Staff
        notes={notes}
        label={
          counting
            ? t('staff.countLabel', { note: name })
            : grade
              ? t('lightning.staffLabelAnswered', { note: name })
              : t('lightning.staffLabel')
        }
      />
    );
    if (grade) feedbackText = staffNameFeedback(t, note, grade.result.isCorrect, part);
    listen = () => void (counting ? playStaffNotes(pathToCount) : playNote(note));
  } else if (question.kind === 'staffText') {
    const { notes } = question;
    title = question.letter
      ? highlightNote(staffTextQuestion(t, question), question.letter)
      : staffTextQuestion(t, question);
    const answer = grade ? question.options[grade.result.correctIndex ?? 0] : undefined;
    const two = notes.length > 1;
    stimulus = (
      <Staff
        clef={question.clef ? 'treble' : null}
        notes={notes.map((note, i) => ({
          note,
          tone:
            two && litEvent === i
              ? 'lit'
              : grade?.result.isCorrect && (!two || answer === `note${i + 1}`)
                ? 'correct'
                : undefined,
          label: two ? String(i + 1) : undefined,
        }))}
        label={t(two ? 'staff.twoNotesLabel' : question.clef ? 'lightning.staffLabel' : 'staff.noClefLabel')}
      />
    );
    if (answer && grade) feedbackText = staffTextFeedback(t, question, answer, grade.result.isCorrect, part);
    listen = () => void playShown(notes);
  } else if (question.kind === 'keyChoice') {
    const { lit } = question.keyboard;
    const two = question.ask === 'whichKey';
    const counting = question.ask === 'countNotes';
    title = question.letter ? highlightNote(keyChoiceText(t, question), question.letter) : keyChoiceText(t, question);
    const rightAt = grade?.result.correctIndex ?? 0;
    const marks: Record<number, KeyMark> = {};
    if (grade) {
      if (two) {
        marks[lit[rightAt]!] = 'correct';
        if (!grade.result.isCorrect) marks[lit[1 - rightAt]!] = 'wrong';
      } else if (counting) for (const key of keysAsked(question)) marks[key] = 'correct';
      else if (grade.result.isCorrect) for (const key of lit) marks[key] = 'correct';
      feedbackText = keyChoiceFeedback(t, question, question.options[rightAt]!, grade.result.isCorrect);
    }
    const count = question.keyboard.whiteKeys;
    stimulus = (
      <PianoKeyboard
        view={question.keyboard}
        marks={marks}
        numbers={two ? lit : undefined}
        // only to look at: two octaves fit the screen, so the Dós can be counted
        fit={counting}
        label={
          two
            ? t('keyboard.twoLitLabel', { count })
            : question.ask === 'countBlacks'
              ? t('keyboard.groupLitLabel', { count })
              : undefined
        }
        noteName={(n) => noteName(n.note)}
      />
    );
    listen = () => void playKey(two ? lit[rightAt]! : counting ? keysAsked(question)[0]! : lit[0]!);
  } else {
    const st = question.stimulus;
    const right = grade ? question.options[grade.result.correctIndex ?? 0]! : undefined;
    title = nameQuestionText(t, st);
    if (st.type === 'key') {
      const lit = st.keyboard.lit[0]!;
      stimulus = (
        <PianoKeyboard
          view={st.keyboard}
          marks={grade?.result.isCorrect ? { [lit]: 'correct' } : {}}
          noteName={(n) => noteName(n.note)}
        />
      );
      listen = () => void playKey(lit);
    } else if (grade && right) {
      // after the answer, the names are shown on the keyboard
      const keys = textAnswerKeys(st, right);
      stimulus = (
        <PianoKeyboard
          view={keys.view}
          marks={{ [keys.answer]: 'correct' }}
          label={t('names.answeredKeys', {
            given: letterName(st.type === 'gap' ? right : st.type === 'between' ? st.low : st.letter),
            note: letterName(right),
          })}
          noteName={(n) => noteName(n.note)}
        />
      );
      listen = () => void playKey(keys.answer);
    } else if (st.type === 'gap') {
      stimulus = (
        <p aria-label={t('names.gapLabel')} className="text-[32px] leading-10 font-extrabold tracking-tight">
          {gapText(st.sequence)}
        </p>
      );
    }
    if (grade && right) feedbackText = nameFeedback(t, st, right, grade.result.isCorrect);
  }

  return (
    <RoundTemplate
      bar={bar}
      note={note}
      stageLabel={stageLabel}
      question={title}
      stimulus={stimulus}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={answerWords}
            compact={answerWords.some((w) => w.length > 8)}
            correctIndex={grade?.result.correctIndex}
            chosenIndex={chosenIndex}
            pendingIndex={pendingIndex}
            onChoose={choose}
            keyboard={!exitOpen}
          />
          {errorLine}
        </>
      }
      answersHint={t('round.shortcutsHint')}
      dialog={dialog}
      feedback={
        // JSX, not feedbackPanel(): the listen button reaches a ref, so it is only passed, never run here
        feedbackText &&
        grade && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={feedbackText.title}
            line={feedbackText.line}
            onListen={listen}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
