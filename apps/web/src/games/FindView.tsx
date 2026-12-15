import { midiOf, whiteKeyNote } from '@clube/theory';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey } from '../audio/piano';
import { type KeyMark, PianoKeyboard, Staff, type StaffNote } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { findFeedback, findPromptText, noteToTap } from '../game-text/keyboard-text';
import { staffNoteName } from '../game-text/staff-game-text';
import { noteName } from '../game-text/treble-reading-text';
import { type QuestionViewProps, highlightNote, resultOf } from './question-view';

/** Ache no instrumento: a keyboard to tap. */
export function FindView({ question, game, paused, errorLine, frame }: QuestionViewProps<'find'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const wrong = grade ? !grade.result.isCorrect : false;
  // keys tapped on the question on screen, before the answer is sent
  const [taps, setTaps] = useState<{ question: number; keys: number[] }>({ question: -1, keys: [] });
  const tapped = taps.question === current ? taps.keys : [];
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
  const feedbackText =
    grade && findFeedback(t, question.prompt, answeredKeys, resultOf(grade.result), grade.result.correctKeys ?? []);
  return (
    <RoundTemplate
      {...frame}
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
                    ? t('lightning.staffLabelAnswered', {
                        note: staffNoteName(t, staffNote),
                        clef: t('staff.clefs.treble'),
                      })
                    : t('lightning.staffLabel', { clef: t('staff.clefs.treble') })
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
            disabled={Boolean(grade) || game.pending !== undefined || paused}
            fit={Boolean(grade)}
            reveal={staffNote && midiOf(staffNote)}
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
