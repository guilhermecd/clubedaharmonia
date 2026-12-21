import type { KeyboardView } from '@clube/games';
import { type PitchedNote, midiOf, otherClef, parsePitchedNote, pitchedNote, whiteKeyNote } from '@clube/theory';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Icon } from '../components/atoms';
import type { KeyMark } from '../components/molecules/PianoKeyboard';
import {
  AnswerGrid,
  BarsDrawing,
  ContourDrawing,
  HeardLengths,
  PianoKeyboard,
  SoundButtons,
  Staff,
  WayArrows,
} from '../components/molecules';
import { soundLength } from '../audio/sounds';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { gapLine, listenFeedback, listenQuestionText, optionLabel, staffPlacesLabel } from '../game-text/listen-text';
import { noteName } from '../game-text/treble-reading-text';
import { substageTitle } from '../game-text/trail-text';
import { LENGTH_PROMPTS, barsLabel, contourMovesLabel, movesOf, pathFeedback, withReview } from '../game-text/t1-text';
import { useHeardSounds } from './heard-sounds';
import { type QuestionViewProps, shortcutsHint } from './question-view';
import { COUNT_DELAY } from './staff-player';
import { TEXT_KEYBOARD } from './text-keyboard';
import { soundMs } from '../audio/sound-clock';

const LOW_COMMON = midiOf(parsePitchedNote('A3'));
const HIGH_COMMON = midiOf(parsePitchedNote('E4'));
/** Lá3–Mi4: the notes the two clefs both show near their staff. */
const inBothClefs = (note: PitchedNote) => midiOf(note) >= LOW_COMMON && midiOf(note) <= HIGH_COMMON;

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
  // (after the answer, `litEvent` is the note sounding now: it lights on the keyboard or on the staff)
  const { playing, litEvent, play, stop, waiting, soundLine } = useHeardSounds(question.sounds, question);
  // T2 v2.0 (A5): the key chosen in silence, sent with "Pronto" (kept with its question)
  const [chosenKey, setChosenKey] = useState<{ question: number; key: number }>();
  // T1 v2.0: the option chosen before "Pronto" (kept with its question)
  const [chosenOption, setChosenOption] = useState<{ question: number; index: number }>();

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
  const t1 = question.prompt.startsWith('t1');
  const labels = question.options.map((o, i) =>
    t1 && o.kind === 'contour'
      ? contourMovesLabel(t, o.value)
      : o.kind === 'bars'
        ? barsLabel(t, o.value)
        : o.kind === 'staff'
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
  const locked = !grade && waiting;
  const chosen = chosenOption?.question === current ? chosenOption.index : undefined;
  const send = (index: number) => {
    stop();
    game.answer({ optionIndex: index });
  };
  const wideStaves = Boolean(question.replayAfterAnswer && question.prompt === 'staffMelody');
  const replayAll = () => void play(question.sounds.map((_, i) => i));
  const chosenOptionNow = chosenAt === undefined ? undefined : question.options[chosenAt];
  const feedbackText =
    grade && right && chosenOptionNow
      ? // T1 v2.0 (DC): the moves of the drawing chosen, counted against the right ones
        question.prompt === 't1PathAll' && right.kind === 'contour' && chosenOptionNow.kind === 'contour'
        ? // a choice is ✓ or ✗: the moves right are told, never as ~
          {
            ...pathFeedback(t, movesOf(right.value), movesOf(chosenOptionNow.value)),
            ...(grade.result.isCorrect ? {} : { title: t('listen.t1.listenAgain') }),
          }
        : listenFeedback(t, question, right, chosenOptionNow, grade.result.isCorrect)
      : undefined;
  // T1.7 reviews: after a mistake, the part to take up again
  const feedbackShown =
    feedbackText && grade
      ? withReview(t, feedbackText, question.reviewOf, grade.result.isCorrect, (p) => substageTitle(t, p))
      : undefined;
  // T2.7: after a mistake, the melody plays again with its keys lighting up
  // T2 v2.0 (T2.7): after any answer, on a keyboard with the names, as long as the melody needs
  const heardNames = question.replayAfterAnswer && melodyKeys && !written && !kinds.has('staff');
  const showKeys = Boolean(grade && melodyKeys && (heardNames || !grade.result.isCorrect));
  const keysView = heardNames && melodyKeys ? melodyView(melodyKeys) : TEXT_KEYBOARD;
  // T2 v2.0 (A5): 3 keys numbered on the question's keyboard, chosen in silence, then "Pronto"
  const keyQuestion = question.prompt === 'lastKey' ? question.keyboard : undefined;
  const candidates = question.options.flatMap((o) => (o.kind === 'key' ? [o.value] : []));
  const chosenKeyNow = chosenKey?.question === current ? chosenKey.key : undefined;
  const answeredKey = grade && 'optionIndex' in grade.answer ? candidates[grade.answer.optionIndex] : undefined;
  const rightKey = grade ? candidates[grade.result.correctIndex ?? 0] : undefined;
  const keyMarks: Record<number, KeyMark> = grade
    ? { ...(answeredKey !== undefined ? { [answeredKey]: 'wrong' as const } : {}), [rightKey!]: 'correct' as const }
    : chosenKeyNow !== undefined
      ? { [chosenKeyNow]: 'chosen' as const }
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
                <SoundButtons
                  count={question.sounds.length}
                  playing={playing}
                  onPlay={(i) => void play([i])}
                  reference={question.reference}
                />
                {soundLine}
                {grade && LENGTH_PROMPTS.has(question.prompt) && (
                  // T1.4: only after the answer, how long each sound lasted ("veja os comprimentos")
                  <HeardLengths
                    lengths={question.sounds.map(soundLength)}
                    names={question.sounds.map((_, i) => t('soundSequence.card', { number: i + 1 }))}
                    label={t('listen.bars.heard')}
                  />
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
                <SoundButtons
                  count={question.sounds.length}
                  playing={playing}
                  onPlay={(i) => void play([i])}
                  reference={question.reference}
                />
                {soundLine}
                {grade && LENGTH_PROMPTS.has(question.prompt) && (
                  // T1.4: only after the answer, how long each sound lasted ("veja os comprimentos")
                  <HeardLengths
                    lengths={question.sounds.map(soundLength)}
                    names={question.sounds.map((_, i) => t('soundSequence.card', { number: i + 1 }))}
                    label={t('listen.bars.heard')}
                  />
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
                disabled={chosenKeyNow === undefined || locked || game.pending !== undefined || paused}
                onClick={() =>
                  chosenKeyNow !== undefined && game.answer({ optionIndex: candidates.indexOf(chosenKeyNow) })
                }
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
              // T1 v2.0: a tap chooses (and can change), "Pronto" sends; choosing plays nothing
              selectedIndex={question.confirm ? chosen : undefined}
              onChoose={(index) => {
                if (question.confirm) {
                  if (game.pending === undefined) setChosenOption({ question: current, index });
                } else send(index);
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
                kinds.has('instrument') ||
                kinds.has('contour') ||
                kinds.has('bars') ||
                kinds.has('staff') ||
                kinds.has('arrow')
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
                      if (o.kind === 'bars') {
                        // T1 v2.0 (TD): one scale for both drawings
                        const longest = Math.max(
                          ...question.options.flatMap((c) => (c.kind === 'bars' ? c.value : [])),
                        );
                        return <BarsDrawing lengths={o.value} label={labels[i]!} longest={longest} />;
                      }
                      if (o.kind === 'contour') {
                        // one scale for all the drawings: they start at the same height (T1 v2.0)
                        const top = Math.max(...question.options.flatMap((c) => (c.kind === 'contour' ? c.value : [])));
                        return <ContourDrawing heights={o.value} label={labels[i]!} top={top} />;
                      }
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
            {question.confirm && !grade && (
              <Button
                fullWidth
                disabled={chosen === undefined || locked || game.pending !== undefined || paused}
                onClick={() => chosen !== undefined && send(chosen)}
              >
                {t('sequence.ready')}
              </Button>
            )}
            {errorLine}
          </>
        )
      }
      answersHint={keyQuestion ? undefined : shortcutsHint(t, question.options.length)}
      feedback={
        grade &&
        feedbackShown && (
          // JSX, not feedbackPanel(): the listen button reaches a ref, so it is only passed, never run here
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={feedbackShown.title}
            line={feedbackShown.line}
            onListen={showKeys || kinds.has('staff') ? replayLit : replayAll}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
