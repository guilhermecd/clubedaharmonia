import { midiOf, whiteKeyNote } from '@clube/theory';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey } from '../audio/piano';
import {
  KeyboardMinimap,
  type KeyMark,
  type MiddleCPlace,
  PianoKeyboard,
  Staff,
  type StaffNote,
} from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName, readsWithClefs } from '../game-text/clef-text';
import { findFeedback, findPromptText, noteToTap } from '../game-text/keyboard-text';
import { staffNoteName } from '../game-text/staff-game-text';
import { noteName } from '../game-text/treble-reading-text';
import { type QuestionViewProps, highlightNote, resultOf } from './question-view';

/** What is said over the 15 keys: what the dot is, or which way to drag to find it. */
const MIDDLE_C_LINE = {
  inView: 'keyboard.soundsMiddleC',
  left: 'keyboard.middleCOnTheLeft',
  right: 'keyboard.middleCOnTheRight',
} as const;

/** Ache no instrumento: a keyboard to tap. */
export function FindView({ question, game, part, paused, errorLine, frame }: QuestionViewProps<'find'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const wrong = grade ? !grade.result.isCorrect : false;
  // keys tapped on the question on screen, before the answer is sent
  const [taps, setTaps] = useState<{ question: number; keys: number[] }>({ question: -1, keys: [] });
  const tapped = taps.question === current ? taps.keys : [];
  const [middleCPlace, setMiddleCPlace] = useState<MiddleCPlace>('inView');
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
    findFeedback(
      t,
      question.prompt,
      answeredKeys,
      resultOf(grade.result),
      grade.result.correctKeys ?? [],
      readsWithClefs(part) ? clef : undefined,
    );
  return (
    <RoundTemplate
      {...frame}
      question={'letter' in question.prompt ? highlightNote(prompt.title, question.prompt.letter) : prompt.title}
      stimulus={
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
            {question.keyboard.minimap
              ? t('staff.write.keyHintMap')
              : question.keyboard.labels
                ? t('keyboard.sounds')
                : readsWithClefs(part) && question.keyboard.whiteKeys > 8
                  ? t(MIDDLE_C_LINE[middleCPlace])
                  : t('keyboard.soundsNoNames')}
          </p>
          {question.keyboard.minimap && (
            <KeyboardMinimap first={question.keyboard.first} whiteKeys={question.keyboard.whiteKeys} />
          )}
          <PianoKeyboard
            key={current}
            view={question.keyboard}
            marks={marks}
            onTap={tap}
            disabled={Boolean(grade) || game.pending !== undefined || paused}
            // one octave from Fá to Fá is never dragged (T4.7)
            fit={Boolean(grade) || (readsWithClefs(part) && question.keyboard.whiteKeys <= 8)}
            short={readsWithClefs(part) && Boolean(grade)}
            reveal={staffNote && midiOf(staffNote)}
            onMiddleC={readsWithClefs(part) ? setMiddleCPlace : undefined}
            // T3.6 starts on the Dó central, already known by its place
            middleC={readsWithClefs(part)}
            noteName={(n) => noteName(n.note)}
          />
          {errorLine}
        </>
      }
      feedback={
        grade && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedbackText!.title}
            line={feedbackText!.line}
            onListen={() => void playKey(grade.result.correctKeys?.[0] ?? answeredKeys[0]!)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
