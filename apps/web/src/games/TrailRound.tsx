import {
  type FindPrompt,
  type KeyboardView,
  type ListenOption,
  type ListenPrompt,
  type Sound,
  type NameStimulus,
  type PublicQuestion,
  type TrailAnswer,
  explainAnswer,
} from '@clube/games';
import { type Letter, type PitchedNote, midiOf, pitchedNote } from '@clube/theory';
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
} from '../components/molecules';
import { ExitDialog, Feedback, type Mistake } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  findFeedback,
  findMistake,
  findPromptText,
  gapText,
  letterName,
  nameFeedback,
  nameQuestionText,
} from '../game-text/keyboard-text';
import { listenFeedback, listenQuestionText, optionLabel } from '../game-text/listen-text';
import { substageTitle } from '../game-text/trail-text';
import { noteName, trebleReadingFeedback } from '../game-text/treble-reading-text';
import { useRound } from '../hooks';
import type { RoundEnd } from './LightningStaffRound';

const pitched = (n: { letter: string; accidental: number; octave: number }): PitchedNote => ({
  note: { letter: n.letter as Letter, accidental: 0 },
  octave: n.octave,
});
const keyboardView = (k: NonNullable<TrailQuestionDto['keyboard']>): KeyboardView => ({
  first: pitched(k.first),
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
            : ({ kind: o.kind, value: o.value } as ListenOption),
      ),
      ...(q.startLetter ? { startLetter: q.startLetter as Letter } : {}),
      ...(q.melodyKeys ? { melodyKeys: q.melodyKeys } : {}),
    };
  }
  const options = (q.options ?? []).map((o) => o.letter as Letter);
  if (q.kind === 'staff') return { kind: 'staff', index: q.index, note: pitched(q.note!), options };
  if (q.kind === 'find') {
    return {
      kind: 'find',
      index: q.index,
      keyboard: keyboardView(q.keyboard!),
      prompt: q.prompt as unknown as FindPrompt,
      taps: q.taps ?? 1,
    };
  }
  const st = q.stimulus!;
  const stimulus: NameStimulus =
    st.type === 'key'
      ? { type: 'key', keyboard: keyboardView(st.keyboard!) }
      : st.type === 'gap'
        ? { type: 'gap', sequence: (st.sequence ?? []).map((l) => (l ? (l as Letter) : null)) }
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

/** One octave and a key, to show the names of a text question on the keyboard after the answer. */
const TEXT_KEYBOARD: KeyboardView = { first: pitchedNote('C', 4), whiteKeys: 8, labels: true, lit: [] };

/**
 * Keys shown after a text question: the given note (lit) and the answer (✓). Si → Dó goes to
 * the next Dó; a gap has only the answer.
 */
function textAnswerKeys(stimulus: NameStimulus, right: Letter): { given?: number; answer: number } {
  const key = (letter: Letter, octave: number) => midiOf(pitchedNote(letter, octave));
  if (stimulus.type === 'after') return { given: key(stimulus.letter, 4), answer: key(right, right === 'C' ? 5 : 4) };
  if (stimulus.type === 'before') {
    return { given: key(stimulus.letter, stimulus.letter === 'C' ? 5 : 4), answer: key(right, 4) };
  }
  return { answer: key(right, 4) };
}

/**
 * A round of the trail, whatever the part asks: a note on the staff, a lit key or a text
 * with 4 names (Relâmpago), or a keyboard to tap (Ache no instrumento). A review part mixes
 * them in the same round. The API opens the round and grades each answer; this screen
 * explains the grade. Every key tapped sounds.
 */
export function TrailRound({
  open,
  stageLabel,
  substage,
  exitTo,
  renderEnd,
}: {
  open: () => Promise<{ sessionId: string; questions: (TrailQuestionDto & { substage?: string })[] }>;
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
    question?.kind === 'name' && question.stimulus.type === 'key' ? question.stimulus.keyboard.lit[0] : undefined;
  useEffect(() => {
    if (litToPlay === undefined) return;
    const activated = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (activated ?? current > 0) void playKey(litToPlay);
  }, [litToPlay, current]);

  // Ouça e responda: the sounds play on their own once, half a second apart; any can play again
  const [playing, setPlaying] = useState<number | undefined>();
  // T2.7 after a mistake: the key of the note sounding now
  const [litMelodyKey, setLitMelodyKey] = useState<number | undefined>();
  const playToken = useRef(0);
  const listenSounds = question?.kind === 'listen' ? question.sounds : undefined;
  const play = async (indexes: readonly number[], lightKeys?: readonly number[]) => {
    if (!listenSounds) return;
    const token = ++playToken.current;
    await stopSounds().catch(() => undefined);
    for (const [n, i] of indexes.entries()) {
      if (token !== playToken.current) return;
      if (n > 0) await new Promise((r) => window.setTimeout(r, SOUND_GAP * 1000));
      setPlaying(i);
      await playSound(listenSounds[i]!, lightKeys ? (e) => setLitMelodyKey(lightKeys[e]) : undefined).catch(
        () => undefined,
      );
    }
    if (token === playToken.current) {
      setPlaying(undefined);
      setLitMelodyKey(undefined);
    }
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
      setLitMelodyKey(undefined);
    };
    // play once per question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listenSounds]);

  const exit = () => {
    if (game.graded.length === 0) void navigate(exitTo);
    else setExitOpen(true);
  };

  /** Letter of an option answer. */
  const optionLetter = (q: PublicQuestion, index: number) =>
    q.kind === 'find' || q.kind === 'listen' ? undefined : q.options[index];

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
      const chosen = 'optionIndex' in g.answer ? optionLetter(q, g.answer.optionIndex) : undefined;
      const right = optionLetter(q, g.result.correctIndex ?? -1);
      return right && chosen ? [{ right: letterName(right), chosen: letterName(chosen) }] : [];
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

  const bar = (
    <RoundBar
      title={question.kind === 'find' ? t('find.name') : t('lightning.name')}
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
    return (
      <RoundTemplate
        bar={bar}
        stageLabel={stageLabel}
        question={
          question.prompt.type === 'group' || question.prompt.type === 'neighbor'
            ? prompt.title
            : highlightNote(prompt.title, question.prompt.letter)
        }
        wideAnswers={question.keyboard.whiteKeys > 7}
        questionHint={
          question.taps > 1 && !grade && tapped.length > 0 ? t('find.tapsLeft', { count: left }) : prompt.hint
        }
        answers={
          <>
            <p className="text-base leading-6 font-semibold text-texto-secundario">
              {question.keyboard.labels ? t('keyboard.sounds') : t('keyboard.soundsNoNames')}
            </p>
            <PianoKeyboard
              key={current}
              view={question.keyboard}
              marks={marks}
              onTap={tap}
              disabled={Boolean(grade) || game.pending !== undefined || exitOpen}
              fit={Boolean(grade)}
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
    const labels = question.options.map((o) => optionLabel(t, o));
    const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
    const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
    const right = grade ? question.options[grade.result.correctIndex ?? 0] : undefined;
    const kinds = new Set(question.options.map((o) => o.kind));
    const melodyKeys = question.melodyKeys;
    const replayWithKeys = () => void play([0], melodyKeys);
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
        stageLabel={stageLabel}
        question={text.title}
        questionHint={text.hint}
        stimulus={
          showKeys && melodyKeys ? (
            <PianoKeyboard
              view={{ ...TEXT_KEYBOARD, lit: litMelodyKey !== undefined ? [litMelodyKey] : [] }}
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
              renderOption={
                kinds.has('instrument') || kinds.has('contour')
                  ? (i) => {
                      const o = question.options[i]!;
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
              onListen={showKeys ? replayWithKeys : replayAll}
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
  const right = grade ? question.options[grade.result.correctIndex ?? 0]! : undefined;
  const choose = (index: number) => {
    if (question.kind === 'staff' && !grade && game.pending === undefined) void playNote(question.note);
    game.answer({ optionIndex: index });
  };

  let title: string;
  let stimulus: ReactNode;
  let feedbackText: { title: string; line: string } | undefined;
  let listen: () => void = () => {};
  if (question.kind === 'staff') {
    const explanation =
      grade && chosenIndex !== undefined
        ? explainAnswer(
            {
              index: question.index,
              note: question.note,
              options: question.options.map((letter) => ({ letter, accidental: 0 })),
              correctIndex: grade.result.correctIndex!,
            },
            { letter: question.options[chosenIndex]!, accidental: 0 },
          )
        : undefined;
    title = t('lightning.questionTrebleReading');
    stimulus = (
      <Staff
        note={question.note}
        highlight={explanation?.result === 'correct' ? 'correct' : undefined}
        label={
          grade ? t('lightning.staffLabelAnswered', { note: noteName(question.note.note) }) : t('lightning.staffLabel')
        }
      />
    );
    feedbackText = explanation && trebleReadingFeedback(t, explanation);
    listen = () => void playNote(question.note);
  } else {
    const st = question.stimulus;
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
          view={{ ...TEXT_KEYBOARD, lit: keys.given !== undefined ? [keys.given] : [] }}
          marks={{ [keys.answer]: 'correct' }}
          label={t('names.answeredKeys', {
            given: letterName(st.type === 'gap' ? right : st.letter),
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
      stageLabel={stageLabel}
      question={title}
      stimulus={stimulus}
      answers={
        <>
          <AnswerGrid
            key={current}
            options={question.options.map(letterName)}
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
      feedback={feedbackText && feedbackPanel(feedbackText, listen)}
    />
  );
}
