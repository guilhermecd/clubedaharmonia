import { otherClef } from '@clube/theory';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/atoms';
import type { KeyMark } from '../components/molecules/PianoKeyboard';
import { AnswerGrid, KeyStaffView, MeterScoreView, PianoKeyboard, RhythmLine, Staff } from '../components/molecules';
import { keyStaffLabel } from '../game-text/keysig-text';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import {
  gapLine,
  isSoundQualityPrompt,
  listenAnswerFeedback,
  listenQuestionText,
  optionLabel,
  staffPlacesLabel,
} from '../game-text/listen-text';
import { chordKeysLabel, isChordByEar } from '../game-text/chord-text';
import { noteName } from '../game-text/note-name';
import { scoreLabel, meterOptionLabel, timeText } from '../game-text/meter-text';
import { lineLabel, rhythmOptionLabel } from '../game-text/rhythm-text';
import { barsLabel, contourMovesLabel } from '../game-text/sound-quality-text';
import { soundMs } from '../audio/sound-clock';
import { useHeardSounds } from './heard-sounds';
import { HeardSounds } from './listen/HeardSounds';
import { ListenOption, isDrawn } from './listen/ListenOption';
import { inBothClefs, melodyView } from './listen/melody-keys';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { useQuestionChoice } from './question-state';
import { COUNT_DELAY } from './staff-player';
import { TEXT_KEYBOARD } from './text-keyboard';

/**
 * Ouça e responda: 1 to 3 sounds and the answers. Three ways to answer: an option of the grid
 * (written or drawn, `ListenOption`), an option chosen and then "Pronto" (`confirm`, T1 v2.0), or
 * one of 3 numbered keys chosen in silence and then "Pronto" (`lastKey`, T2 v2.0 A5). After the
 * answer, what was heard shows: the melody on the keys or on the staff, on the other clef too.
 */
export function ListenView({ question, game, paused, frame }: QuestionViewProps<'listen'>) {
  const { t } = useTranslation();
  const { grade, current } = game;

  // Ouça e responda: the sounds play on their own once, half a second apart; any can play again
  // (after the answer, `litEvent` is the note sounding now: it lights on the keyboard or on the staff)
  const { playing, litEvent, play, stop, waiting, soundLine } = useHeardSounds(question.sounds, question);
  // T2 v2.0 (A5): the key chosen in silence, sent with "Pronto"
  const [chosenKey, chooseKey] = useQuestionChoice<number>(current);
  // T1 v2.0: the option chosen before "Pronto"
  const [chosen, choose] = useQuestionChoice<number>(current);

  // T3.7 and T4.8: after a mistake, the melody plays again with its notes lighting one by one
  const written = question.written;
  const replayOnMistake = Boolean(
    grade &&
    (question.replayAfterAnswer || (!grade.result.isCorrect && (question.options[0]?.kind === 'staff' || written))),
  );
  // T4.8 PA: the right sound is the one that plays again
  const replayed = question.prompt === 'soundOfStaff' ? (grade?.result.correctIndex ?? 0) : 0;
  useEffect(() => {
    if (!replayOnMistake) return;
    const timer = window.setTimeout(() => void play([replayed], true), soundMs(COUNT_DELAY * 1000));
    return () => {
      window.clearTimeout(timer);
      stop();
    };
    // once per mistake
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayOnMistake, current]);

  const text = listenQuestionText(t, question);
  // T1 v2.0: a drawing said move by move ("sobe, repete, desce")
  const t1 = isSoundQualityPrompt(question.prompt);
  const labels = question.options.map((o, i) =>
    t1 && o.kind === 'contour'
      ? contourMovesLabel(t, o.value)
      : o.kind === 'bars'
        ? barsLabel(t, o.value)
        : o.kind === 'rhythm'
          ? rhythmOptionLabel(t, o, i)
          : o.kind === 'pulses' || o.kind === 'score'
            ? meterOptionLabel(t, o, i)
            : o.kind === 'keyStaff' || o.kind === 'keySignature'
              ? `${t('listen.staffOption', { number: i + 1 })}: ${optionLabel(t, o)}`
              : o.kind === 'staff'
                ? `${t('listen.staffOption', { number: i + 1 })}: ${question.replayAfterAnswer ? staffPlacesLabel(t, o.value) : optionLabel(t, o)}`
                : o.kind === 'keys' && question.prompt === 'triadKeys'
                  ? chordKeysLabel(t, o.value.lit, i + 1)
                  : optionLabel(t, o),
  );
  // a word too long for a third of the screen next to its ✓ or ✗ ("Continuou igual")
  const longWord =
    question.options.length === 3 &&
    !question.options.some(isDrawn) &&
    labels.some((label) => label.split(' ').some((word) => word.length > 8));
  const chosenAt = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingAt = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  const right = grade ? question.options[grade.result.correctIndex ?? 0] : undefined;
  const kinds = new Set(question.options.map((o) => o.kind));
  const melodyKeys = question.melodyKeys;
  const replayLit = () => void play([replayed], true);
  // T3.7 level 2: the first note heard is the Dó central, which is not on the staff
  // T3 v2.0 AF: the one note of the right staff stays plain (the melody lights on the staff above)
  const litOnStaff =
    litEvent === undefined
      ? undefined
      : question.prompt === 'staffNote'
        ? litEvent - 1
        : question.prompt === 'lastNote'
          ? undefined
          : litEvent;
  const locked = !grade && waiting;
  const busy = locked || game.pending !== undefined || paused;
  const send = (index: number) => {
    stop();
    game.answer({ optionIndex: index });
  };
  const wideStaves = Boolean(question.replayAfterAnswer && question.prompt === 'staffMelody');
  const replayAll = () => void play(question.sounds.map((_, i) => i));
  const chosenOption = chosenAt === undefined ? undefined : question.options[chosenAt];
  const feedback =
    grade && right && chosenOption
      ? listenAnswerFeedback(t, question, right, chosenOption, grade.result.isCorrect)
      : undefined;
  // T2.7: after a mistake, the melody plays again with its keys lighting up
  // T2 v2.0 (T2.7): after any answer, on a keyboard with the names, as long as the melody needs
  const heardNames = question.replayAfterAnswer && melodyKeys && !written && !kinds.has('staff');
  const showKeys = Boolean(grade && melodyKeys && (heardNames || !grade.result.isCorrect));
  const keysView = heardNames && melodyKeys ? melodyView(melodyKeys) : TEXT_KEYBOARD;
  // T2 v2.0 (A5): 3 keys numbered on the question's keyboard, chosen in silence, then "Pronto"
  const keyQuestion = question.prompt === 'lastKey' ? question.keyboard : undefined;
  const candidates = question.options.flatMap((o) => (o.kind === 'key' ? [o.value] : []));
  const answeredKey = grade && 'optionIndex' in grade.answer ? candidates[grade.answer.optionIndex] : undefined;
  const rightKey = grade ? candidates[grade.result.correctIndex ?? 0] : undefined;
  const keyMarks: Record<number, KeyMark> = grade
    ? { ...(answeredKey !== undefined ? { [answeredKey]: 'wrong' as const } : {}), [rightKey!]: 'correct' as const }
    : chosenKey !== undefined
      ? { [chosenKey]: 'chosen' as const }
      : {};
  const gap = question.gapNames;
  const gapFilled = grade && right?.kind === 'names' ? right.value[0] : undefined;
  const gapShown = gap && (
    <p
      className="text-center text-2xl leading-8 font-extrabold"
      aria-label={t('listen.gapLabel', { names: gapLine(t, gap, gapFilled) })}
    >
      {gapLine(t, gap, gapFilled)}
    </p>
  );
  const sounds = (
    <HeardSounds
      question={question}
      playing={playing}
      onPlay={(i) => void play([i])}
      soundLine={soundLine}
      answered={Boolean(grade)}
    />
  );
  // T4.8: the staff of the question (PA's melody; AR's written note, the hidden one after the answer)
  const writtenClef = question.clefSign ?? 'treble';
  const writtenStaff = written && (
    <Staff
      // small after the answer, beside the other clef
      option={Boolean(grade)}
      clef={writtenClef}
      tall={writtenClef === 'bass' ? 'above' : 'below'}
      label={t(question.shown ? 'listen.referenceLabel' : 'listen.writtenLabel', {
        clef: clefName(t, writtenClef),
        count: written.length,
      })}
      notes={written.slice(0, grade ? written.length : (question.shown ?? written.length)).map((note, n) => ({
        note,
        tone: litEvent === undefined ? 'plain' : litEvent === n ? 'lit' : 'faded',
      }))}
    />
  );
  // after the answer, the same notes on the other clef, when both clefs show them (Lá3–Mi4)
  const rightStaff = right?.kind === 'staff' ? right : undefined;
  const shownMelody = rightStaff?.clefSign ? rightStaff.value : written;
  const shownClef = rightStaff?.clefSign ?? writtenClef;
  const onOtherClef =
    grade && shownMelody && (rightStaff?.clefSign || question.clefSign) && shownMelody.every((n) => inBothClefs(n))
      ? otherClef(shownClef)
      : undefined;

  const stimulus = keyQuestion ? (
    <div className="flex flex-col gap-3">
      {!grade && sounds}
      <PianoKeyboard
        view={{
          ...keyQuestion,
          labels: Boolean(grade),
          lit: litEvent !== undefined && melodyKeys ? [melodyKeys[litEvent]!] : grade ? [] : keyQuestion.lit,
        }}
        marks={keyMarks}
        numbers={candidates}
        // only the numbered keys answer, in silence, once the melody has been heard
        onTap={
          grade
            ? undefined
            : (midi) => {
                if (!locked && candidates.includes(midi) && game.pending === undefined) chooseKey(midi);
              }
        }
        disabled={locked || paused}
        noteName={(n) => noteName(n.note)}
      />
    </div>
  ) : grade && wideStaves ? undefined : showKeys && melodyKeys ? (
    <div className="flex flex-col gap-3">
      {gapShown}
      <PianoKeyboard
        // T2 v2.0: the whole melody lit while it is not playing, one key at a time while it plays
        view={{
          ...keysView,
          lit: litEvent !== undefined ? [melodyKeys[litEvent]!] : heardNames ? [...melodyKeys] : [],
        }}
        marks={{}}
        label={t(heardNames ? 'listen.heardKeys' : 'listen.melodyKeys')}
        noteName={(n) => noteName(n.note)}
        fit={Boolean(heardNames)}
        short={Boolean(heardNames)}
      />
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      {grade && (written || onOtherClef) ? (
        // after the answer: the staff of the question whole, and the same notes on the other clef
        // when both clefs show them; the feedback plays the sound again
        <div className={written && onOtherClef ? 'grid grid-cols-2 gap-3' : 'mx-auto w-1/2'}>
          {written && writtenStaff}
          {onOtherClef && shownMelody && (
            <Staff
              option
              clef={onOtherClef}
              tall={onOtherClef === 'bass' ? 'above' : 'below'}
              label={t('listen.otherClefLabel', { clef: clefName(t, onOtherClef) })}
              notes={shownMelody.map((note) => ({ note }))}
            />
          )}
        </div>
      ) : (
        <>
          {writtenStaff}
          {question.rhythm && (
            <RhythmLine size="option" groups={question.rhythm} label={lineLabel(t, question.rhythm)} />
          )}
          {/* T9: the notes written under a key signature (none yet in AC60), read with the sound */}
          {question.keyStaff && <KeyStaffView staff={question.keyStaff} label={keyStaffLabel(t, question.keyStaff)} />}
          {/* T6: the written bar asked about, or the time signature given */}
          {question.score && (
            <MeterScoreView size="option" score={question.score} label={scoreLabel(t, question.score)} />
          )}
          {question.meter && !question.score && question.prompt !== 't6WhichMeter' && (
            <MeterScoreView
              size="piece"
              score={{ time: question.meter, notes: [], bars: [], end: 'none' }}
              label={t('meter.labels.time', { time: timeText(question.meter) })}
            />
          )}
          {gapShown}
          {sounds}
        </>
      )}
    </div>
  );

  const answers = keyQuestion ? (
    <>
      {!grade && (
        <Button
          fullWidth
          disabled={chosenKey === undefined || busy}
          onClick={() => chosenKey !== undefined && game.answer({ optionIndex: candidates.indexOf(chosenKey) })}
        >
          {t('sequence.ready')}
        </Button>
      )}
    </>
  ) : (
    <>
      <AnswerGrid
        key={current}
        options={labels}
        correctIndex={grade?.result.correctIndex}
        chosenIndex={chosenAt}
        pendingIndex={pendingAt}
        // T1 v2.0: a tap chooses (and can change), "Pronto" sends; choosing plays nothing
        selectedIndex={question.confirm ? chosen : undefined}
        onChoose={(index) => {
          if (question.confirm) {
            if (game.pending === undefined) choose(index);
          } else send(index);
        }}
        keyboard={!paused}
        locked={locked}
        columns={
          // T3 v2.0 AM/AX: the two staves one under the other, long enough to read 5 notes on a phone
          // T1.5 IE: a word as long as "Continuou", with its ✓ or ✗, does not fit 3 side by side
          // T6: marks of the pulse as wide as the screen, so 12 of them stay readable
          kinds.has('names') || kinds.has('run') || wideStaves || longWord || kinds.has('pulses')
            ? 1
            : question.options.length === 3 &&
                !kinds.has('instrument') &&
                !kinds.has('semitones') &&
                !kinds.has('symbol')
              ? 3
              : 2
        }
        compact={labels.some((l) => l.length > 8) || kinds.has('instrument')}
        plain={
          kinds.has('staff') ||
          kinds.has('rhythm') ||
          kinds.has('figure') ||
          kinds.has('pulses') ||
          kinds.has('score') ||
          kinds.has('keyStaff') ||
          kinds.has('keySignature') ||
          kinds.has('timeline') ||
          kinds.has('steps') ||
          kinds.has('keys') ||
          kinds.has('attacks')
        }
        renderOption={
          question.options.some(isDrawn)
            ? (i) =>
                isDrawn(question.options[i]!) ? (
                  <ListenOption
                    options={question.options}
                    index={i}
                    label={labels[i]!}
                    right={Boolean(grade) && i === grade?.result.correctIndex}
                    chosenWrong={Boolean(grade) && i === chosenAt && !grade?.result.isCorrect}
                    litNote={grade && i === grade.result.correctIndex ? litOnStaff : undefined}
                    wide={wideStaves}
                    numbered={Boolean(question.replayAfterAnswer)}
                    compactArrows={Boolean(grade) && labels.length > 3}
                  />
                ) : undefined
            : undefined
        }
      />
      {question.confirm && !grade && (
        <Button fullWidth disabled={chosen === undefined || busy} onClick={() => chosen !== undefined && send(chosen)}>
          {t('sequence.ready')}
        </Button>
      )}
    </>
  );

  return (
    <RoundTemplate
      {...frame}
      beside={isChordByEar(question.prompt)}
      question={text.title}
      questionHint={text.hint}
      // T3 v2.0 AM/AX after the answer: the two long staves and the feedback, which plays it again
      // T2 v2.0 (T2.7): the melody's keyboard and a longer feedback after the answer
      // T9: a staff with its key signature over the answers is tall before the answer too
      tight={Boolean((grade && (wideStaves || heardNames || isChordByEar(question.prompt))) || question.keyStaff)}
      stimulus={stimulus}
      answers={answers}
      answersHint={keyQuestion ? undefined : shortcutsHint(t, question.options.length)}
      feedback={
        grade &&
        feedback && (
          // JSX, not feedbackPanel(): the listen button reaches a ref, so it is only passed, never run here
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={feedback.title}
            line={feedback.line}
            onListen={showKeys || kinds.has('staff') ? replayLit : replayAll}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
