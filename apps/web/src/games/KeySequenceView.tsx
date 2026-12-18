import { keySequenceCounts } from '@clube/games';
import { whiteKeyNote } from '@clube/theory';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey } from '../audio/piano';
import { Button, Icon } from '../components/atoms';
import { type KeyMark, KeyboardMinimap, PianoKeyboard, Staff } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { keySequenceFeedback, referenceName } from '../game-text/keyboard-text';
import { noteName } from '../game-text/treble-reading-text';
import { type QuestionViewProps, resultOf } from './question-view';
import { useStaffPlayer } from './staff-player';

const PLACE =
  'flex h-12 w-full items-center justify-center gap-1 rounded-xl text-[22px] leading-7 font-extrabold md:h-16 md:text-2xl';

/**
 * Monte a sequência no teclado (T4 v2.0): the notes on the staff, played in order on the keys. A
 * key may come again; "Apagar" takes the last one back, "Pronto" waits for every note. After the
 * answer the melody sounds, each note lit.
 */
export function KeySequenceView(props: QuestionViewProps<'keySequence'>) {
  // the places are empty again at every question
  return <KeySequenceQuestionView key={props.game.current} {...props} />;
}

function KeySequenceQuestionView({ question, game, paused, errorLine, frame }: QuestionViewProps<'keySequence'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { notes, keyboard, clefSign: clef = 'treble' } = question;
  const { litEvent, playStaffNotes } = useStaffPlayer([], current);
  const [keys, setKeys] = useState<number[]>([]);
  const locked = Boolean(grade) || game.pending !== undefined || paused;
  const right = grade?.result.correctKeys;
  const given = grade && 'keys' in grade.answer ? grade.answer.keys : keys;

  const tap = (midi: number) => {
    // T3 v2.0: nothing sounds before "Pronto"
    if (!question.silentTaps) void playKey(midi);
    if (locked || keys.length >= notes.length) return;
    setKeys([...keys, midi]);
  };
  const ready = () => {
    void playStaffNotes(notes);
    game.answer({ keys });
  };

  const marks: Record<number, KeyMark> = {};
  for (const key of given) marks[key] = 'chosen';
  if (right) {
    given.forEach((key, i) => (marks[key] = key === right[i] ? 'correct' : 'wrong'));
    right.forEach((key, i) => {
      if (given[i] !== key && marks[key] !== 'correct') marks[key] = 'missed';
    });
  }
  const feedback =
    grade && right && keySequenceFeedback(t, notes, keySequenceCounts(right, given), resultOf(grade.result));
  const tone = (i: number) => {
    if (litEvent !== undefined) return i === litEvent ? 'lit' : 'faded';
    return right && given[i] === right[i] ? 'correct' : undefined;
  };
  const keyWord = (midi: number | undefined) => {
    const note = midi === undefined ? undefined : whiteKeyNote(midi);
    return note ? noteName(note.note) : t('keySequence.blackKey');
  };

  const places = (
    <ol
      aria-label={t('keySequence.places')}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${notes.length}, minmax(0, 1fr))` }}
    >
      {notes.map((_, i) => {
        const number = i + 1;
        const key = given[i];
        if (right) {
          const ok = key === right[i];
          return (
            <li key={i} className="flex flex-col gap-1.5" data-result={ok ? 'correct' : 'wrong'}>
              <span
                className={`${PLACE} ${ok ? 'bg-acerto text-texto-sobre-acerto' : 'bg-fora text-texto-sobre-fora'}`}
              >
                {keyWord(key)}
                <Icon name={ok ? 'check' : 'cross'} size={18} />
                <span className="sr-only">{t(ok ? 'sequence.right' : 'sequence.wrong')}</span>
              </span>
            </li>
          );
        }
        return (
          <li key={i}>
            <span
              className={`${PLACE} ${
                key !== undefined
                  ? 'border-2 border-primaria bg-item-ativo text-texto'
                  : i === keys.length
                    ? 'border-[3px] border-destaque bg-fundo'
                    : 'border-2 border-dashed border-vazio-borda bg-fundo'
              }`}
            >
              {key !== undefined ? (
                <>
                  <Icon name="check" size={18} />
                  <span className="sr-only">{t('keySequence.filled', { number })}</span>
                </>
              ) : (
                <span className="sr-only">{t('sequence.empty', { number })}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <RoundTemplate
      {...frame}
      question={t('keySequence.question')}
      questionHint={
        grade
          ? undefined
          : keyboard.reference !== undefined
            ? `${t('keySequence.hint')} ${t('keyboard.dotIs', { reference: referenceName(t, keyboard.reference) })}`
            : t(keyboard.minimap ? 'keySequence.hintMap' : 'keySequence.hint')
      }
      tight={Boolean(grade)}
      wideAnswers={keyboard.whiteKeys > 8}
      stimulus={
        <div className="flex flex-col gap-3">
          <Staff
            notes={notes.map((note, i) => ({ note, tone: tone(i) }))}
            clef={clef}
            label={t('sequence.staffLabel', { count: notes.length, clef: clefName(t, clef) })}
          />
          {places}
        </div>
      }
      answers={
        <>
          {keyboard.minimap && <KeyboardMinimap first={keyboard.first} whiteKeys={keyboard.whiteKeys} />}
          <PianoKeyboard
            view={keyboard}
            marks={marks}
            onTap={tap}
            disabled={locked}
            fit={Boolean(grade) || keyboard.whiteKeys <= 8}
            // the staff, the places and the buttons share the screen with it
            short
            middleC={keyboard.reference === undefined}
            dot={keyboard.reference}
            noteName={(n) => noteName(n.note)}
          />
          {!grade && (
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                disabled={locked || keys.length === 0}
                onClick={() => setKeys(keys.slice(0, -1))}
              >
                {t('keySequence.undo')}
              </Button>
              <Button disabled={locked || keys.length < notes.length} onClick={ready}>
                {t('sequence.ready')}
              </Button>
            </div>
          )}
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
            onListen={() => void playStaffNotes(notes)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
