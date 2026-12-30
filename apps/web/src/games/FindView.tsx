import { midiOf, simpleSpellings, whiteKeyNote } from '@clube/theory';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Sound, attacksSound, blockSound, inARow, pathSound } from '@clube/games';
import { playKey } from '../audio/piano';
import { playSound, stopSounds } from '../audio/sounds';
import {
  MeterScoreView,
  KeyboardMinimap,
  type KeyMark,
  KeyStaffView,
  type MiddleCPlace,
  PianoKeyboard,
  Staff,
  SoundButtons,
  type StaffNote,
} from '../components/molecules';
import { Feedback } from '../components/organisms';
import { Button } from '../components/atoms';
import { RoundTemplate } from '../components/templates';
import { clefName, readsWithClefs } from '../game-text/clef-text';
import { findFeedback, findPromptText, noteToTap, referenceName } from '../game-text/keyboard-text';
import { staffNoteName } from '../game-text/staff-game-text';
import { noteName } from '../game-text/note-name';
import { isPitchFind, pitchFindFeedback, pitchFindText, visualLabel } from '../game-text/pitch-text';
import { isScaleFind, scaleFindFeedback, scaleFindText } from '../game-text/scale-text';
import { isKeysigFind, keyStaffLabel, keysigFindFeedback, keysigFindText } from '../game-text/keysig-text';
import { isIntervalFind } from '../game-text/interval-text';
import { chordFindFeedback, chordFindText, contextText, isChordFind } from '../game-text/chord-text';
import { ContextLine } from './ChordView';
import { useHeardSounds } from './heard-sounds';
import { type QuestionViewProps, highlightNote, resultOf } from './question-view';

/** Plays the right path again (T7.10, T8), or the notes of a row of T9 (400 ms each, one every 500 ms). */
function playPath(keys: string) {
  const row = keys.startsWith('row:');
  const midis = keys.replace('row:', '').split(',').map(Number);
  const sound = row ? attacksSound(midis.map((m) => simpleSpellings(m)[0]!)) : pathSound(midis);
  void stopSounds()
    .catch(() => undefined)
    .then(() => playSound(sound))
    .catch(() => undefined);
}

/** T10: pairs of notes in a row, one pair after the other ("60,64;60,63"), while `alive`. */
async function playPairs(pairs: string, alive: () => boolean = () => true) {
  await stopSounds().catch(() => undefined);
  for (const pair of pairs.split(';')) {
    if (!alive()) return;
    await playSound(inARow(pair.split(',').map(Number))).catch(() => undefined);
  }
}

/** Chords one after the other, each with its notes at once ("60,64,67;60,63,67"), while `alive`. */
async function playChords(chords: string, alive: () => boolean = () => true) {
  await stopSounds().catch(() => undefined);
  for (const chord of chords.split(';')) {
    if (!alive()) return;
    await playSound(blockSound(chord.split(',').map(Number))).catch(() => undefined);
  }
}

/** What is said over the 15 keys: what the dot is, or which way to drag to find it. */
const MIDDLE_C_LINE = {
  inView: 'keyboard.soundsMiddleC',
  left: 'keyboard.middleCOnTheLeft',
  right: 'keyboard.middleCOnTheRight',
} as const;

/** The same, for the reference of register of T3 v2.0. */
const DOT_LINE = {
  inView: 'keyboard.dotIs',
  left: 'keyboard.dotOnTheLeft',
  right: 'keyboard.dotOnTheRight',
} as const;

/**
 * Ache no instrumento: a keyboard to tap. T3 v2.0 (`confirm`): a tap chooses a key in silence,
 * another tap changes it, "Pronto" sends it, and then the right key sounds; the keyboard starts
 * at its left end whatever the answer, with a dot on the reference of register.
 */
export function FindView(props: QuestionViewProps<'find'>) {
  const { prompt } = props.question;
  return prompt.type === 'heard' || prompt.type === 'heardChord' ? (
    <HeardFindView {...props} sound={prompt.sound} />
  ) : (
    <FindQuestionView {...props} />
  );
}

/** Notes to hear, then the ones not told on the keys (T10: the second of two; a chord: the two over its root): they open once the sound is heard to its end. */
function HeardFindView({ sound, ...props }: QuestionViewProps<'find'> & { sound: Sound }) {
  // the same list while the question is the same: a new one plays on its own
  const sounds = useMemo(() => [sound], [sound]);
  const { playing, play, stop, waiting, soundLine } = useHeardSounds(sounds, props.question);
  const panel = (
    <div className="flex flex-col gap-3 deitado:gap-1 deitado:[&>div]:flex-row deitado:[&>div]:justify-center">
      <SoundButtons count={1} playing={playing} onPlay={(i) => void play([i])} />
      {soundLine}
    </div>
  );
  return <FindQuestionView {...props} listening={{ waiting, stop, panel }} />;
}

/** What a question with a sound to hear adds to the keyboard. */
interface Listening {
  /** Not heard to its end yet: the keys wait. */
  readonly waiting: boolean;
  readonly stop: () => void;
  readonly panel: ReactNode;
}

function FindQuestionView({
  question,
  game,
  part,
  paused,
  frame,
  listening,
}: QuestionViewProps<'find'> & { listening?: Listening }) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const wrong = grade ? !grade.result.isCorrect : false;
  // keys tapped on the question on screen, before the answer is sent
  const [taps, setTaps] = useState<{ question: number; keys: number[] }>({ question: -1, keys: [] });
  const tapped = taps.question === current ? taps.keys : [];
  const [middleCPlace, setMiddleCPlace] = useState<MiddleCPlace>('inView');
  // T2 v2.0 (R3): select and unselect in silence, "Pronto" sends; nothing says how many
  const multi = Boolean(question.multiSelect);
  // T7.10 and T8, Caminho das notas: one key per step, a key may come again; "Apagar" and "Pronto".
  // T8 (EM15): the keys given before the start are lit too; the start is the last lit key
  const path = question.prompt.type === 'path' || question.prompt.type === 'scalePath';
  // T9 (AC41): the notes of a staff tapped in order, one key each; "Apagar" and "Pronto" as a path
  const row = question.prompt.type === 'keyStaff' && question.taps > 1;
  const start = question.keyboard.lit.at(-1);
  // the root (or the bass) of a chord stays lit and is never one of the keys chosen
  const chord = isChordFind(question.prompt) ? question.prompt : undefined;
  const prompt = isPitchFind(question.prompt)
    ? pitchFindText(t, question.prompt, question.keyboard.lit)
    : isScaleFind(question.prompt)
      ? scaleFindText(t, question.prompt, question.keyboard.lit)
      : isKeysigFind(question.prompt)
        ? keysigFindText(t, question.prompt)
        : chord
          ? chordFindText(t, chord)
          : findPromptText(t, question.prompt, multi ? 0 : question.taps);
  const confirm = Boolean(question.confirm) && !row;
  const fromStart = isIntervalFind(question.prompt);
  const reference = question.keyboard.reference;
  const tap = (midi: number) => {
    if (multi) {
      if (chord && midi === start) return;
      if (grade || game.pending !== undefined) return;
      const keys = tapped.includes(midi) ? tapped.filter((k) => k !== midi) : [...tapped, midi];
      setTaps({ question: current, keys });
      return;
    }
    if (path || row) {
      void playKey(midi);
      if (grade || game.pending !== undefined || tapped.length >= question.taps) return;
      setTaps({ question: current, keys: [...tapped, midi] });
      return;
    }
    if (confirm) {
      // chosen, not sent: no sound, and another key takes its place
      if (!grade && game.pending === undefined) setTaps({ question: current, keys: [midi] });
      return;
    }
    void playKey(midi);
    if (grade || game.pending !== undefined || tapped.includes(midi)) return;
    const keys = [...tapped, midi];
    setTaps({ question: current, keys });
    if (keys.length === question.taps) game.answer({ keys });
  };
  const answeredKeys = grade && 'keys' in grade.answer ? grade.answer.keys : tapped;
  // T3 v2.0: the right key sounds once the answer is sent
  const rightKey = confirm && grade ? grade.result.correctKeys?.[0] : undefined;
  useEffect(() => {
    if (rightKey !== undefined && !fromStart && !chord) void playKey(rightKey);
    // `chord` changes only with the question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rightKey, fromStart, current]);
  // T10: the two notes from the start: the ones given first when they were wrong, then the right ones
  const heardPairs =
    fromStart && rightKey !== undefined
      ? [...(wrong ? [[start!, answeredKeys[0]!]] : []), [start!, rightKey]].map((p) => p.join(',')).join(';')
      : undefined;
  useEffect(() => {
    if (heardPairs === undefined) return;
    let alive = true;
    void playPairs(heardPairs, () => alive);
    return () => {
      alive = false;
    };
  }, [heardPairs, current]);
  // a chord: the one given, when it was wrong, then the right one, each with its root
  const rightChord = chord && grade ? [start!, ...(grade.result.correctKeys ?? [])].join(',') : undefined;
  const heardChords =
    rightChord && wrong && answeredKeys.length > 0
      ? `${[start!, ...answeredKeys].join(',')};${rightChord}`
      : rightChord;
  useEffect(() => {
    if (heardChords === undefined) return;
    let alive = true;
    void playChords(heardChords, () => alive);
    return () => {
      alive = false;
    };
  }, [heardChords, current]);
  // T7.10 and T8: after the answer, the right path sounds from its start (FICHA: "tocar caminho correto")
  // T9 (AC41): the notes of the row as the questions play them; "row:" marks them in the key
  const rightPath =
    (path || row) && grade
      ? `${row ? 'row:' : ''}${[...(row ? [] : [start!]), ...(grade.result.correctKeys ?? [])].join(',')}`
      : undefined;
  useEffect(() => {
    if (rightPath !== undefined) playPath(rightPath);
  }, [rightPath, current]);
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
  // T3.6: the note to read; after a mistake, the note tapped next to it, in red
  const staffNote = noteToTap(question.prompt);
  const clef = ('clefSign' in question.prompt && question.prompt.clefSign) || 'treble';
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
  const feedbackText =
    grade &&
    (chord
      ? chordFindFeedback(t, chord, resultOf(grade.result), answeredKeys, start, grade.result.correctKeys ?? [])
      : isPitchFind(question.prompt)
        ? pitchFindFeedback(
            t,
            question.prompt,
            resultOf(grade.result),
            answeredKeys,
            start,
            grade.result.correctKeys ?? [],
          )
        : isKeysigFind(question.prompt)
          ? keysigFindFeedback(t, question.prompt, resultOf(grade.result), answeredKeys, grade.result.correctKeys ?? [])
          : isScaleFind(question.prompt)
            ? scaleFindFeedback(
                t,
                question.prompt,
                resultOf(grade.result),
                answeredKeys,
                start,
                grade.result.correctKeys ?? [],
              )
            : findFeedback(
                t,
                question.prompt,
                answeredKeys,
                resultOf(grade.result),
                grade.result.correctKeys ?? [],
                readsWithClefs(part) ? clef : undefined,
                Boolean(question.naturalOnly),
                multi,
              ));
  return (
    <RoundTemplate
      {...frame}
      beside={Boolean(listening || chord)}
      question={'letter' in question.prompt ? highlightNote(prompt.title, question.prompt.letter) : prompt.title}
      stimulus={
        listening ? (
          !grade && listening.panel
        ) : chord ? (
          chord.type === 'chord' && chord.context && <ContextLine>{contextText(t, chord.context)}</ContextLine>
        ) : question.prompt.type === 'keyStaff' ? (
          <KeyStaffView staff={question.prompt.staff} label={keyStaffLabel(t, question.prompt.staff)} />
        ) : question.prompt.type === 'measure' ? (
          <MeterScoreView
            score={question.prompt.score}
            label={visualLabel(t, { type: 'measure', score: question.prompt.score })}
          />
        ) : (
          staffNote && (
            <Staff
              notes={staffNotes}
              clef={clef}
              label={
                tappedNote
                  ? t('staff.askedAndTapped')
                  : pair
                    ? t('staff.twoNotesLabel')
                    : grade
                      ? t('lightning.staffLabelAnswered', {
                          note: staffNoteName(t, staffNote),
                          clef: clefName(t, clef),
                        })
                      : t('lightning.staffLabel', { clef: clefName(t, clef) })
              }
            />
          )
        )
      }
      wideAnswers={question.keyboard.whiteKeys > 7}
      // T2.6 (15 white keys): the feedback is long, and the keyboard stays clear of it
      // T9: a staff with its key signature over a long keyboard is tall before the answer too
      // T10: the sound to hear, its line and the map of the keyboard are tall too
      tight={Boolean(
        ((staffNote || question.keyboard.whiteKeys > 8) && grade) || question.prompt.type === 'keyStaff' || listening,
      )}
      questionHint={
        path && !grade
          ? `${prompt.hint ?? ''} ${t('pitch.find.stepsDone', { done: tapped.length, total: question.taps })}`
          : row && !grade
            ? `${prompt.hint ?? ''} ${t('keysig.find.rowDone', { done: tapped.length, total: question.taps })}`
            : question.taps > 1 && !grade && tapped.length > 0
              ? t('find.tapsLeft', { count: left })
              : confirm && !grade && !chord
                ? t('find.confirmHint')
                : question.groupArea && !grade
                  ? t('find.hintGroupArea')
                  : prompt.hint
      }
      answers={
        <>
          <p
            className={`text-base leading-6 font-semibold text-texto-secundario ${staffNote && grade ? 'max-md:hidden' : ''}`}
          >
            {reference !== undefined
              ? t(DOT_LINE[middleCPlace], { reference: referenceName(t, reference) })
              : question.keyboard.minimap
                ? t('staff.write.keyHintMap')
                : question.keyboard.labels
                  ? t('keyboard.sounds')
                  : readsWithClefs(part) && question.keyboard.whiteKeys > 8
                    ? t(MIDDLE_C_LINE[middleCPlace])
                    : t(multi ? 'keyboard.silentNoNames' : 'keyboard.soundsNoNames')}
          </p>
          {question.keyboard.minimap && (
            <KeyboardMinimap first={question.keyboard.first} whiteKeys={question.keyboard.whiteKeys} />
          )}
          <PianoKeyboard
            key={current}
            view={question.keyboard}
            marks={marks}
            onTap={tap}
            disabled={Boolean(grade) || game.pending !== undefined || paused || Boolean(listening?.waiting)}
            // one octave from Fá to Fá is never dragged (T4.7)
            fit={Boolean(grade) || ((readsWithClefs(part) || confirm) && question.keyboard.whiteKeys <= 8)}
            short={readsWithClefs(part) && Boolean(grade)}
            // T3 v2.0: the start never depends on the answer
            reveal={confirm ? undefined : staffNote && midiOf(staffNote)}
            onMiddleC={readsWithClefs(part) || reference !== undefined ? setMiddleCPlace : undefined}
            // T3.6 starts on the Dó central, already known by its place
            middleC={readsWithClefs(part) && reference === undefined}
            dot={reference}
            groupAreas={Boolean(question.groupArea)}
            noteName={(n) => noteName(n.note)}
          />
          {(path || row) && !grade && (
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={tapped.length === 0 || game.pending !== undefined || paused}
                onClick={() => setTaps({ question: current, keys: tapped.slice(0, -1) })}
              >
                {t('pitch.find.erase')}
              </Button>
              <Button
                className="flex-[2]"
                disabled={tapped.length < question.taps || game.pending !== undefined || paused}
                onClick={() => game.answer({ keys: tapped })}
              >
                {t('sequence.ready')}
              </Button>
            </div>
          )}
          {(confirm || multi) && !grade && (
            <Button
              fullWidth
              // R3: never empty
              disabled={
                tapped.length < (multi ? 1 : question.taps) ||
                game.pending !== undefined ||
                paused ||
                listening?.waiting
              }
              onClick={() => {
                listening?.stop();
                game.answer({ keys: tapped });
              }}
            >
              {t('sequence.ready')}
            </Button>
          )}
        </>
      }
      feedback={
        grade && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedbackText!.title}
            line={feedbackText!.line}
            onListen={() =>
              rightChord !== undefined
                ? void playChords(rightChord)
                : rightPath !== undefined
                  ? playPath(rightPath)
                  : fromStart && rightKey !== undefined
                    ? void playPairs(`${start!},${rightKey}`)
                    : void playKey(grade.result.correctKeys?.[0] ?? answeredKeys[0]!)
            }
            onContinue={game.next}
          />
        )
      }
    />
  );
}
