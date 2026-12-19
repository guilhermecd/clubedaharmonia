import type { KeyboardView } from '@clube/games';
import { type PitchedNote, midiOf, otherClef, parsePitchedNote, pitchedNote, whiteKeyNote } from '@clube/theory';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, preloadSounds, stopSounds } from '../audio/sounds';
import { Button, Icon } from '../components/atoms';
import type { KeyMark } from '../components/molecules/PianoKeyboard';
import { AnswerGrid, ContourDrawing, PianoKeyboard, SoundButtons, Staff, WayArrows } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { gapLine, listenFeedback, listenQuestionText, optionLabel, staffPlacesLabel } from '../game-text/listen-text';
import { noteName } from '../game-text/treble-reading-text';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { COUNT_DELAY } from './staff-player';
import { TEXT_KEYBOARD } from './text-keyboard';

const LOW_COMMON = midiOf(parsePitchedNote('A3'));
const HIGH_COMMON = midiOf(parsePitchedNote('E4'));
/** Lá3–Mi4: the notes the two clefs both show near their staff. */
const inBothClefs = (note: PitchedNote) => midiOf(note) >= LOW_COMMON && midiOf(note) <= HIGH_COMMON;

/** Seconds between the sounds that play on their own ("meio segundo entre eles"). */
const SOUND_GAP = 0.5;

/**
 * T2 v2.0 (T2.7): the keys of a melody after the answer, with their names: from the Dó of its
 * lowest octave, at least 8 white keys, up to its highest key.
 */
function melodyView(keys: readonly number[]): KeyboardView {
  const octave = Math.floor(Math.min(...keys) / 12) - 1;
  const first = pitchedNote('C', octave);
  const whites = (k: number) => (Math.floor(k / 12) - 1 - octave) * 7 + 'CDEFGAB'.indexOf(whiteKeyNote(k)!.note.letter);
  return { first, whiteKeys: Math.max(8, whites(Math.max(...keys)) + 1), labels: true, lit: [] };
}

/** Ouça e responda: 1 to 3 sounds and the answers. */
export function ListenView({ question, game, paused, errorLine, frame }: QuestionViewProps<'listen'>) {
  const { t } = useTranslation();
  const { grade, current } = game;

  // Ouça e responda: the sounds play on their own once, half a second apart; any can play again
  const [playing, setPlaying] = useState<number | undefined>();
  // after the answer, the note sounding now: it lights on the keyboard (T2.7) or on the staff (T3)
  const [litEvent, setLitEvent] = useState<number | undefined>();
  const playToken = useRef(0);
  // T3 v2.0: the answers open once the sound has played to its end; a sound that failed is never a
  // mistake of the student, it only asks to play again
  // (kept with the sounds they belong to, so a new question starts unheard)
  const listenSounds = question.sounds;
  // T2 v2.0 (A5): the key chosen in silence, sent with "Pronto" (kept with its question)
  const [chosenKey, setChosenKey] = useState<{ question: number; key: number }>();
  const [heardSounds, setHeardSounds] = useState<typeof listenSounds>();
  const [failedSounds, setFailedSounds] = useState<typeof listenSounds>();
  const heard = heardSounds === listenSounds;
  const soundFailed = failedSounds === listenSounds;
  const play = async (indexes: readonly number[], light = false) => {
    const token = ++playToken.current;
    setFailedSounds(undefined);
    await stopSounds().catch(() => undefined);
    let failed = false;
    for (const [n, i] of indexes.entries()) {
      if (n > 0) await new Promise((r) => window.setTimeout(r, SOUND_GAP * 1000));
      // answered, moved on or left meanwhile: nothing else plays
      if (token !== playToken.current) return;
      setPlaying(i);
      await playSound(listenSounds[i]!, light ? (e) => token === playToken.current && setLitEvent(e) : undefined).catch(
        () => {
          failed = true;
        },
      );
    }
    if (token === playToken.current) {
      setPlaying(undefined);
      setLitEvent(undefined);
      setFailedSounds(failed ? listenSounds : undefined);
      if (!failed && indexes.length === listenSounds.length) setHeardSounds(listenSounds);
    }
  };
  useEffect(() => {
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
    const timer = window.setTimeout(() => void play([replayed], true), COUNT_DELAY * 1000);
    const token = playToken;
    return () => {
      window.clearTimeout(timer);
      token.current++;
      setLitEvent(undefined);
      void stopSounds().catch(() => undefined);
    };
    // once per mistake
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayOnMistake, current]);

  const text = listenQuestionText(t, question);
  const labels = question.options.map((o, i) =>
    o.kind === 'staff'
      ? `${t('listen.staffOption', { number: i + 1 })}: ${question.replayAfterAnswer ? staffPlacesLabel(t, o.value) : optionLabel(t, o)}`
      : optionLabel(t, o),
  );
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
  const locked = Boolean(question.mustHear && !heard && !grade);
  const wideStaves = Boolean(question.replayAfterAnswer && question.prompt === 'staffMelody');
  const replayAll = () => void play(question.sounds.map((_, i) => i));
  const feedbackText =
    grade && right && chosenAt !== undefined
      ? listenFeedback(t, question, right, question.options[chosenAt]!, grade.result.isCorrect)
      : undefined;
  // T2.7: after a mistake, the melody plays again with its keys lighting up
  // T2 v2.0 (T2.7): after any answer, on a keyboard with the names, as long as the melody needs
  const heardNames = question.replayAfterAnswer && melodyKeys && !written && !kinds.has('staff');
  const showKeys = Boolean(grade && melodyKeys && (heardNames || !grade.result.isCorrect));
  const keysView = heardNames && melodyKeys ? melodyView(melodyKeys) : TEXT_KEYBOARD;
  // T2 v2.0 (A5): 3 keys numbered on the question's keyboard, chosen in silence, then "Pronto"
  const keyQuestion = question.prompt === 'lastKey' ? question.keyboard : undefined;
  const candidates = question.options.flatMap((o) => (o.kind === 'key' ? [o.value] : []));
  const chosen = chosenKey?.question === current ? chosenKey.key : undefined;
  const answeredKey = grade && 'optionIndex' in grade.answer ? candidates[grade.answer.optionIndex] : undefined;
  const rightKey = grade ? candidates[grade.result.correctIndex ?? 0] : undefined;
  const keyMarks: Record<number, KeyMark> = grade
    ? { ...(answeredKey !== undefined ? { [answeredKey]: 'wrong' as const } : {}), [rightKey!]: 'correct' as const }
    : chosen !== undefined
      ? { [chosen]: 'chosen' as const }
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
  return (
    <RoundTemplate
      {...frame}
      question={text.title}
      questionHint={text.hint}
      // T3 v2.0 AM/AX after the answer: the two long staves and the feedback, which plays it again
      // T2 v2.0 (T2.7): the melody's keyboard and a longer feedback after the answer
      tight={Boolean(grade && (wideStaves || heardNames))}
      stimulus={
        keyQuestion ? (
          <div className="flex flex-col gap-3">
            {!grade && (
              <>
                <SoundButtons count={question.sounds.length} playing={playing} onPlay={(i) => void play([i])} />
                {soundFailed ? (
                  <p role="alert" className="text-center text-lg">
                    {t('listen.soundFailed')}
                  </p>
                ) : (
                  locked && <p className="text-center text-lg">{t('listen.hearToTheEnd')}</p>
                )}
              </>
            )}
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
                      if (!locked && candidates.includes(midi) && game.pending === undefined) {
                        setChosenKey({ question: current, key: midi });
                      }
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
                {gapShown}
                <SoundButtons count={question.sounds.length} playing={playing} onPlay={(i) => void play([i])} />
                {soundFailed ? (
                  <p role="alert" className="text-center text-lg">
                    {t('listen.soundFailed')}
                  </p>
                ) : (
                  locked && <p className="text-center text-lg">{t('listen.hearToTheEnd')}</p>
                )}
              </>
            )}
          </div>
        )
      }
      answers={
        keyQuestion ? (
          <>
            {!grade && (
              <Button
                fullWidth
                disabled={chosen === undefined || locked || game.pending !== undefined || paused}
                onClick={() => chosen !== undefined && game.answer({ optionIndex: candidates.indexOf(chosen) })}
              >
                {t('sequence.ready')}
              </Button>
            )}
            {errorLine}
          </>
        ) : (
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
              keyboard={!paused}
              locked={locked}
              columns={
                // T3 v2.0 AM/AX: the two staves one under the other, long enough to read 5 notes on a phone
                kinds.has('names') || wideStaves ? 1 : question.options.length === 3 && !kinds.has('instrument') ? 3 : 2
              }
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
                              wide={wideStaves}
                              label=""
                              clef={o.clefSign ?? 'treble'}
                              {...(o.clefSign
                                ? { tall: o.clefSign === 'bass' ? ('above' as const) : ('below' as const) }
                                : {})}
                              notes={o.value.map((note, n) => ({
                                note,
                                tone: lit === undefined || lit === n ? 'plain' : 'faded',
                              }))}
                            />
                            <span className="flex items-center gap-1 text-lg leading-6">
                              {grade && i === grade.result.correctIndex && <Icon name="check" size={20} />}
                              {grade && i === chosenAt && !grade.result.isCorrect && <Icon name="cross" size={20} />}
                              {/* T3 v2.0: the number alone, the same on every staff; the full label is the button's name */}
                              {question.replayAfterAnswer ? i + 1 : t('listen.staffOption', { number: i + 1 })}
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
        )
      }
      answersHint={keyQuestion ? undefined : shortcutsHint(t, question.options.length)}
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
