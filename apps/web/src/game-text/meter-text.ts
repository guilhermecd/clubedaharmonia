import type {
  ListenOption,
  MeterOption,
  MeterScore,
  PublicListenQuestion,
  PublicMeterQuestion,
  PulseDiagram,
} from '@clube/games';
import { type MeterNote, type RhythmSymbol, type TimeSignature, notesUnits, unitsOf } from '@clube/theory';
import type { TFunction } from 'i18next';
import { noteName } from './note-name';
import { figureName, unitsText } from './rhythm-text';
import { keyWords } from './keysig-text';

/*
 * T6 · Compasso simples: the words of the questions, options, labels and feedback (texts in
 * packages/i18n, `meter.*`). Lengths are said in beats of the semínima, as in T5.
 */

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;

/** "3/4". */
export const timeText = (time: TimeSignature): string => `${time.beats}/${time.unit}`;

/** "mínima pontuada", "pausa de semínima". */
export function symbolText(t: TFunction, symbol: RhythmSymbol): string {
  const name = figureName(t, symbol.figure, symbol.rest);
  return symbol.dotted ? tr(t)('meter.labels.dotted', { name }) : name;
}

/** A note of a stretch for screen readers: "semínima, Lá, ligada à seguinte". */
function noteLabel(t: TFunction, n: MeterNote): string {
  const parts = [symbolText(t, n)];
  if (n.pitch && !n.rest) parts.push(noteName(n.pitch.note));
  if (n.tie) parts.push(tr(t)('meter.labels.tied'));
  return parts.join(', ');
}

/** A written stretch for screen readers: "Fórmula 3/4: semínima, mínima | semínima…, barra final". */
export function scoreLabel(t: TFunction, score: MeterScore): string {
  const f = tr(t);
  const bars = new Set(score.bars);
  const items = score.notes.flatMap((n, i) => [
    ...(score.gap === i ? [f('meter.labels.gap')] : []),
    ...(bars.has(i) && i > 0 ? [f('meter.labels.bar')] : []),
    noteLabel(t, n),
  ]);
  if (score.gap === score.notes.length) items.push(f('meter.labels.gap'));
  if (score.fullRest) items.splice(0, items.length, f('meter.labels.fullRest'));
  const sign = score.sign === 'common' ? 'C' : score.sign === 'cut' ? f('meter.labels.cut') : undefined;
  const head = score.time ? f('meter.labels.time', { time: sign ?? timeText(score.time) }) : f('meter.labels.noTime');
  const end = score.end === 'final' ? [f('meter.labels.finalBar')] : [];
  // T9: the key signature after the clef, said by the places of its signs
  const key = score.key ? `${keyWords(t, score.key)}, ` : '';
  return `${key}${head}: ${[...items, ...end].join(', ')}`;
}

/** Marks of the pulse for screen readers: "forte, fraco, fraco | forte…". */
export function pulsesLabel(t: TFunction, diagram: PulseDiagram): string {
  const f = tr(t);
  const marks = diagram.marks.map((m, i) => {
    const word = f(`meter.marks.${m}`);
    return diagram.group && i > 0 && i % diagram.group === 0 ? `${f('meter.labels.bar')}, ${word}` : word;
  });
  return f('meter.labels.pulses', { marks: marks.join(', ') });
}

/** The words of an option (what screen readers say for a drawing too). */
export function meterOptionWords(t: TFunction, option: MeterOption, index: number): string {
  const f = tr(t);
  switch (option.kind) {
    case 'word':
      return f(`meter.words.${option.value}`);
    case 'count':
      return String(option.value);
    case 'units':
      return unitsText(t, option.value);
    case 'meter':
      return timeText(option.time);
    case 'symbol':
      return symbolText(t, option.symbol);
    case 'score':
      return `${f('meter.labels.card', { number: index + 1 })}: ${scoreLabel(t, option.score)}`;
    case 'pulses':
      return `${f('meter.labels.diagram', { number: index + 1 })}: ${pulsesLabel(t, option.diagram)}`;
    case 'slot':
      return String(option.value + 1);
  }
}

/** The title of a question about the bar. */
export function meterQuestionText(t: TFunction, q: PublicMeterQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const values: Record<string, unknown> = {};
  if (q.between !== undefined) Object.assign(values, { first: q.between, second: q.between + 1 });
  if (q.beats !== undefined) values.beats = q.beats;
  if (q.figure !== undefined) values.figure = figureName(t, q.figure);
  const title = f(`meter.questions.${q.ask}`, values);
  const hint =
    q.ask === 'meterOfPulses' || q.ask === 'meterOfBars'
      ? f('meter.hints.quarterBeat')
      : q.confirm
        ? f('meter.hints.confirm')
        : undefined;
  return hint ? { title, hint } : { title };
}

/** What the visual of a question measures, when the feedback can say it. */
const shownScore = (q: PublicMeterQuestion) => (q.visual?.type === 'score' ? q.visual.score : undefined);

/** The line of the feedback, from the right option. */
export function meterFeedbackLine(t: TFunction, q: PublicMeterQuestion, rightIndex: number): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  const answer = meterOptionWords(t, right, rightIndex);
  const score = shownScore(q);
  switch (q.ask) {
    case 'tiedLength':
    case 'tiedSpan':
      return f('meter.feedback.tied', { value: answer });
    case 'dotAdds':
      return f('meter.feedback.dotAdds', { value: answer });
    case 'dottedLength':
      return f('meter.feedback.dotted', { value: answer });
    case 'notATie':
      return f('meter.feedback.notATie', { number: rightIndex + 1 });
    case 'barWrong': {
      const card = right.kind === 'score' ? right.score : undefined;
      if (!card?.time) return f('meter.feedback.card', { number: rightIndex + 1 });
      return f('meter.feedback.barWrong', {
        number: rightIndex + 1,
        made: unitsText(t, notesUnits(card.notes)),
        total: unitsText(t, card.time.beats * (16 / card.time.unit)),
      });
    }
    case 'howMuchMissing':
    case 'howMuchExtra':
      return score?.time
        ? f(`meter.feedback.${q.ask}`, {
            value: answer,
            made: unitsText(t, notesUnits(score.notes)),
            total: unitsText(t, score.time.beats * (16 / score.time.unit)),
          })
        : f('meter.feedback.answer', { answer });
    case 'fullRestBeats':
      return f('meter.feedback.fullRest', { value: answer });
    case 'countMeasures':
      return f('meter.feedback.measures', { count: Number(answer) });
    case 'beatsOfMeter':
    case 'beatsPerGroup':
      return f('meter.feedback.beats', { count: Number(answer) });
    case 'beatFigure':
    case 'denominatorFigure':
    case 'figureFillsMeasure':
    case 'missingFigure':
    case 'missingRest':
    case 'sameSoundFigure':
      return f('meter.feedback.is', { answer: answer.toLowerCase() });
    case 'startsStrong':
    case 'whichHasMedium':
    case 'splitsBeat':
    case 'eighthsInBeat':
    case 'fillsMeasure':
    case 'barOfMeter':
    case 'whichBeaming':
    case 'sameSoundWriting':
      return f(`meter.feedback.${q.ask}`, { number: rightIndex + 1 });
    case 'whereBar':
      return f('meter.feedback.whereBar', { number: rightIndex + 1 });
    default:
      return f('meter.feedback.answer', { answer });
  }
}

// ---- T6 by ear (`t6…` prompts of Ouça e responda)

/** A T6 question of Ouça e responda (its prompt starts with `t6`). */
export const isT6Listen = (q: Pick<PublicListenQuestion, 'prompt'>): boolean => q.prompt.startsWith('t6');

/** Title and help line of a T6 question by ear. */
export function t6ListenText(t: TFunction, q: PublicListenQuestion): { title: string; hint: string } {
  const f = tr(t);
  const title = f(`meter.questions.${q.prompt}`, { time: q.meter ? timeText(q.meter) : '' });
  const hint = f(
    q.prompt === 't6LoudestBeat' || q.prompt === 't6Louder' || q.prompt === 't6Softer'
      ? 'meter.hints.loud'
      : 'meter.hints.listen',
  );
  return { title, hint };
}

/** The words of a T6 option by ear (what screen readers say for a drawing too). */
export function t6OptionLabel(t: TFunction, option: ListenOption, index: number): string {
  const f = tr(t);
  switch (option.kind) {
    case 'number':
      return String(option.value);
    case 'meter':
      return `${timeText(option.value)} · ${f(`meter.words.${['binary', 'ternary', 'quaternary'][option.value.beats - 2]}`)}`;
    case 'pulses':
      return `${f('meter.labels.diagram', { number: index + 1 })}: ${pulsesLabel(t, option.value)}`;
    case 'score':
      return `${f('meter.labels.card', { number: index + 1 })}: ${scoreLabel(t, option.value)}`;
    default:
      return '';
  }
}

/** The line of the feedback of a T6 question by ear. */
export function t6ListenLine(t: TFunction, q: PublicListenQuestion, rightIndex: number): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  switch (q.prompt) {
    case 't6LoudestBeat':
      return f('meter.feedback.loudest', { number: rightIndex + 1 });
    case 't6AccentEvery':
    case 't6CountingBy':
      return f('meter.feedback.every', { answer: t6OptionLabel(t, right, rightIndex) });
    case 't6SilentBeat':
      return f('meter.feedback.silentBeat', { number: String(right.value) });
    case 't6TiedSound':
    case 't6NoReattack':
    case 't6NoAttackAtBar':
      return f('meter.feedback.oneAttack', { number: rightIndex + 1 });
    case 't6TwoAttacks':
      return f('meter.feedback.twoAttacks', { number: rightIndex + 1 });
    case 't6DottedSound': {
      const note = q.score?.notes[0];
      return note
        ? f('meter.feedback.dottedSound', { number: rightIndex + 1, value: unitsText(t, unitsOf(note)) })
        : f('rhythm.feedback.wasSound', { number: rightIndex + 1 });
    }
    case 't6WhichDiagram':
    case 't6WhichNotation':
      return f('meter.feedback.card', { number: rightIndex + 1 });
    default:
      return f('rhythm.feedback.wasSound', { number: rightIndex + 1 });
  }
}

// ---- Monte o compasso (the `fill` of T5 with a time signature and a fixed start)

/** Title of Monte o compasso: the pieces asked and what they must be, never the length to fill. */
export function meterFillTitle(t: TFunction, q: { pieces: number; rests: number; dotted?: number }): string {
  const key = q.dotted ? 'fillDotted' : q.rests > 0 ? 'fillRest' : 'fill';
  return tr(t)(`meter.questions.${key}`, { count: q.pieces });
}

/** The line of the feedback of Monte o compasso. */
export function meterFillLine(
  t: TFunction,
  q: { units: number; rests: number; dotted?: number; bank: readonly RhythmSymbol[] },
  order: readonly number[],
  result: string,
): string {
  const f = tr(t);
  const pieces = order.map((i) => q.bank[i]!);
  const made = notesUnits(pieces);
  if (result === 'correct') return f('meter.feedback.fillRight');
  if (made === q.units) {
    const dotted = pieces.filter((p) => p.dotted).length;
    if (q.dotted !== undefined && dotted !== q.dotted) {
      return f('meter.feedback.fillDotted', { total: unitsText(t, q.units), dotted: q.dotted });
    }
    return f('rhythm.feedback.fillRests', { total: unitsText(t, q.units), rests: q.rests });
  }
  return f(made < q.units ? 'meter.feedback.fillShort' : 'meter.feedback.fillLong', {
    made: unitsText(t, made),
    total: unitsText(t, q.units),
  });
}
