import {
  type FillQuestion,
  type ListenOption,
  type PublicListenQuestion,
  type PublicRhythmQuestion,
  type PublicRhythmSpotQuestion,
  type RhythmOption,
  type RhythmSpotCard,
} from '@clube/games';
import {
  FIGURE_UNITS,
  type Figure,
  type RhythmGroup,
  type RhythmSymbol,
  QUARTER_BEAT,
  figureOfUnits,
  figureRatio,
  groupUnits,
  stemDirection,
  stemSide,
  totalUnits,
} from '@clube/theory';
import type { TFunction } from 'i18next';

/*
 * T5 · Figuras e pausas: the words of the questions, options, labels and feedback (texts in
 * packages/i18n, `rhythm.*`). Durations are said in beats, the semínima being one.
 */

type Translate = (key: string, values?: Record<string, unknown>) => string;
const tr = (t: TFunction) => t as unknown as Translate;

/** "mínima", "pausa de mínima". */
export const figureName = (t: TFunction, figure: Figure, rest = false): string =>
  tr(t)(rest ? `rhythm.rests.${figure}` : `rhythm.figures.${figure}`);

/** "2 tempos", "1/2 tempo", "1 tempo e meio", "1/4 de tempo", from sixteenths. */
export function unitsText(t: TFunction, units: number): string {
  const beats = Math.floor(units / QUARTER_BEAT);
  const rest = units % QUARTER_BEAT;
  if (rest === 0) return tr(t)('rhythm.beats', { count: beats });
  if (beats === 0)
    return tr(t)(rest === 2 ? 'rhythm.halfBeat' : rest === 1 ? 'rhythm.quarterBeat' : 'rhythm.threeQuarters');
  if (rest === 2) return tr(t)('rhythm.beatsAndHalf', { count: beats });
  return `${tr(t)('rhythm.beats', { count: beats })} + ${unitsText(t, rest)}`;
}

/** A group as screen readers hear it: "mínima", "2 colcheias unidas por uma barra". */
export function groupLabel(t: TFunction, group: RhythmGroup): string {
  if (group.count === 1 || group.rest) {
    const one = figureName(t, group.figure, group.rest);
    return group.count === 1 ? one : Array.from({ length: group.count }, () => one).join(', ');
  }
  return tr(t)('rhythm.labels.group', { count: group.count, plural: tr(t)(`rhythm.plural.${group.figure}`) });
}

/** "Linha rítmica: semínima, 2 colcheias unidas por uma barra, pausa de semínima". */
export const lineLabel = (t: TFunction, groups: readonly RhythmGroup[]): string =>
  tr(t)('rhythm.labels.line', { items: groups.map((g) => groupLabel(t, g)).join(', ') });

/** A piece of a bank (Complete os tempos). */
export const symbolLabel = (t: TFunction, piece: RhythmSymbol): string => figureName(t, piece.figure, piece.rest);

/** The words of an option (also what screen readers say for a drawing). */
export function rhythmOptionWords(t: TFunction, option: RhythmOption): string {
  switch (option.kind) {
    case 'name':
    case 'symbol':
      return figureName(t, option.figure, option.rest);
    case 'units':
      return unitsText(t, option.value);
    case 'count':
      return String(option.value);
    case 'word':
      return tr(t)(`rhythm.words.${option.value}`);
  }
}

/** The title of a Relâmpago about durations. */
export function rhythmQuestionText(t: TFunction, q: PublicRhythmQuestion): { title: string; hint?: string } {
  const f = tr(t);
  const p = q.prompt;
  switch (p.type) {
    case 'name':
      return {
        title: f(
          p.shown.rest
            ? 'rhythm.questions.nameRest'
            : p.shown.count > 1
              ? 'rhythm.questions.nameGroup'
              : 'rhythm.questions.name',
        ),
      };
    case 'symbol':
      return { title: f('rhythm.questions.symbol', { name: figureName(t, p.figure, p.rest) }) };
    case 'trait':
      return { title: f(`rhythm.questions.trait.${p.trait}`) };
    case 'stemDirection':
      return { title: f('rhythm.questions.stemDirection') };
    case 'stemSide':
      return { title: f(`rhythm.questions.stemSide.${p.direction}`), hint: f('rhythm.hints.stemSideGiven') };
    case 'value':
      return { title: f(p.shown.rest ? 'rhythm.questions.valueRest' : 'rhythm.questions.value') };
    case 'valueSymbol':
      return {
        title: f(p.rest ? 'rhythm.questions.valueSymbolRest' : 'rhythm.questions.valueSymbol', {
          value: unitsText(t, p.units),
        }),
      };
    case 'compare':
      return { title: f(`rhythm.questions.${p.rest ? 'compareRest' : 'compare'}.${p.which}`) };
    case 'ratio':
      return {
        title: f('rhythm.questions.ratio', { small: f(`rhythm.plural.${p.small}`), big: figureName(t, p.big) }),
      };
    case 'doubleHalf':
      return { title: f(`rhythm.questions.doubleHalf.${p.relation}`, { name: figureName(t, p.figure) }) };
    case 'compareGroups':
      return { title: f('rhythm.questions.compareGroups') };
    case 'sum':
      return { title: f(p.line.some((g) => g.rest) ? 'rhythm.questions.sumRest' : 'rhythm.questions.sum') };
    case 'gap':
      return {
        title: f(p.rest ? 'rhythm.questions.gapRest' : 'rhythm.questions.gap', { total: unitsText(t, p.units) }),
      };
  }
}

/** The line of the feedback of a Relâmpago about durations, from the right option. */
export function rhythmFeedbackLine(t: TFunction, q: PublicRhythmQuestion, right: RhythmOption): string {
  const f = tr(t);
  const p = q.prompt;
  const answer = rhythmOptionWords(t, right);
  switch (p.type) {
    case 'name':
    case 'symbol':
    case 'trait':
      return f('rhythm.feedback.is', { answer: answer.toLowerCase() });
    case 'value':
      return f('rhythm.feedback.value', { name: figureName(t, p.shown.figure, p.shown.rest), value: answer });
    case 'valueSymbol':
      return f('rhythm.feedback.value', { name: answer.toLowerCase(), value: unitsText(t, p.units) });
    case 'stemDirection': {
      const way = stemDirection(p.note, p.clefSign);
      return f(`rhythm.feedback.stem.${way === 'either' ? 'both' : way}`);
    }
    case 'stemSide':
      return f(`rhythm.feedback.side.${stemSide(p.direction)}`);
    case 'compare': {
      const figures = q.options.flatMap((o) => (o.kind === 'name' || o.kind === 'symbol' ? [o] : []));
      const [longer, shorter] = [...figures]
        .sort((x, y) => FIGURE_UNITS[y.figure] - FIGURE_UNITS[x.figure])
        .map((o) => rhythmOptionWords(t, o).toLowerCase());
      return f('rhythm.feedback.compare', { longer, shorter });
    }
    case 'ratio': {
      const count = figureRatio(p.big, p.small);
      return f('rhythm.feedback.ratio', { count, small: f(`rhythm.plural.${p.small}`), big: figureName(t, p.big) });
    }
    case 'doubleHalf':
      return f(`rhythm.feedback.${p.relation}`, { answer: answer.toLowerCase(), name: figureName(t, p.figure) });
    case 'compareGroups':
      return f('rhythm.feedback.groups', {
        first: unitsText(t, groupUnits(p.first)),
        second: unitsText(t, groupUnits(p.second)),
      });
    case 'sum':
      return f('rhythm.feedback.sum', { value: unitsText(t, totalUnits(p.line)) });
    case 'gap':
      return f('rhythm.feedback.gap', {
        value: unitsText(t, p.units - totalUnits(p.line)),
        answer: answer.toLowerCase(),
      });
  }
}

/** What a card of Ache o erro shows, for screen readers. */
export function spotCardLabel(t: TFunction, card: RhythmSpotCard, index: number): string {
  const f = tr(t);
  const number = index + 1;
  switch (card.type) {
    case 'named':
      return f('rhythm.labels.card', {
        number,
        item: f('rhythm.labels.figure', { name: figureName(t, card.figure, card.rest) }),
        label: figureName(t, card.name, card.rest),
      });
    case 'valued':
      return f('rhythm.labels.card', { number, item: figureName(t, card.figure), label: unitsText(t, card.units) });
    case 'stem':
      return f('rhythm.labels.stemCard', {
        number,
        way: f(`rhythm.labels.stemWay.${card.stem.direction}`),
        side: f(`rhythm.labels.stemSide.${card.stem.side}`),
      });
  }
}

/** The label written under a card (its name or value), right or wrong. */
export function spotCardText(t: TFunction, card: RhythmSpotCard): string {
  if (card.type === 'named') return figureName(t, card.name, card.rest);
  if (card.type === 'valued') return unitsText(t, card.units);
  return '';
}

/** Title of Ache o erro about durations. */
export function rhythmSpotTitle(t: TFunction, q: PublicRhythmSpotQuestion): string {
  const first = q.options[0]!;
  if (first.type === 'stem') return tr(t)('rhythm.questions.spotStem');
  if (first.type === 'valued') return tr(t)('rhythm.questions.spotValued');
  return tr(t)(first.rest ? 'rhythm.questions.spotNamedRest' : 'rhythm.questions.spotNamed');
}

/** The line of the feedback of Ache o erro: what the wrong card really is. */
export function rhythmSpotLine(t: TFunction, card: RhythmSpotCard, clef: 'treble' | 'bass'): string {
  const f = tr(t);
  if (card.type === 'named') {
    return f('rhythm.feedback.spotNamed', {
      right: figureName(t, card.figure, card.rest),
      written: figureName(t, card.name, card.rest),
    });
  }
  if (card.type === 'valued') {
    return f('rhythm.feedback.spotValued', {
      name: figureName(t, card.figure),
      right: unitsText(t, FIGURE_UNITS[card.figure]),
      written: unitsText(t, card.units),
    });
  }
  const way = stemDirection(card.note, clef);
  const rule =
    way === 'either' ? f(`rhythm.feedback.side.${stemSide(card.stem.direction)}`) : f(`rhythm.feedback.stem.${way}`);
  return f('rhythm.feedback.spotStem', { rule });
}

/** Title of Complete os tempos: "Complete 4 tempos com 3 figuras". */
export const fillTitle = (t: TFunction, q: FillQuestion): string =>
  tr(t)(q.rests > 0 ? 'rhythm.questions.fillRest' : 'rhythm.questions.fill', {
    total: unitsText(t, q.units),
    count: q.pieces,
  });

/** The line of the feedback of Complete os tempos. */
export function fillLine(t: TFunction, q: FillQuestion, order: readonly number[], result: string): string {
  const f = tr(t);
  const pieces = order.map((i) => q.bank[i]!);
  const made = totalUnits(pieces);
  if (result === 'correct') return f('rhythm.feedback.fillRight', { total: unitsText(t, q.units), count: q.pieces });
  if (made === q.units) return f('rhythm.feedback.fillRests', { total: unitsText(t, q.units), rests: q.rests });
  return f('rhythm.feedback.fillFar', { made: unitsText(t, made), total: unitsText(t, q.units) });
}

/** A T5 question of Ouça e responda (its prompt starts with `t5`). */
export const isT5Listen = (q: Pick<PublicListenQuestion, 'prompt'>): boolean => q.prompt.startsWith('t5');

/** Title of a T5 question by ear. */
export const t5ListenTitle = (t: TFunction, q: PublicListenQuestion): string =>
  tr(t)(`rhythm.questions.${q.prompt}`, { beats: q.beats === undefined ? '' : unitsText(t, q.beats * QUARTER_BEAT) });

/** The words of a T5 option by ear (also what screen readers say for a drawn figure or line). */
export function t5OptionLabel(t: TFunction, option: ListenOption, index?: number): string {
  switch (option.kind) {
    case 'beats':
      return unitsText(t, option.value * QUARTER_BEAT);
    case 'figure':
      return figureName(t, option.value);
    case 'rhythm':
      return index === undefined
        ? lineLabel(t, option.value)
        : `${tr(t)('rhythm.labels.option', { number: index + 1 })}: ${lineLabel(t, option.value)}`;
    default:
      return '';
  }
}

/** The line of the feedback of a T5 question by ear. */
export function t5ListenLine(t: TFunction, q: PublicListenQuestion, rightIndex: number): string {
  const f = tr(t);
  const right = q.options[rightIndex]!;
  switch (q.prompt) {
    case 't5CountBeats':
      return f('rhythm.feedback.lasted', { value: t5OptionLabel(t, right) });
    case 't5CompareLength':
      return f(`rhythm.feedback.compareLength.${String(right.value)}`);
    case 't5Regular':
      return f('rhythm.feedback.regular', { number: rightIndex + 1 });
    case 't5WhichFigure':
      return right.kind === 'figure'
        ? f('rhythm.feedback.figureOfSound', {
            value: unitsText(t, FIGURE_UNITS[right.value]),
            answer: figureName(t, right.value),
          })
        : '';
    case 't5WhichLine':
      return f('rhythm.feedback.line', { number: rightIndex + 1 });
    default:
      return f('rhythm.feedback.wasSound', { number: rightIndex + 1 });
  }
}

/** The figure of a length in sixteenths, for a sound alone (T5.7). */
export const figureOfLength = (units: number): Figure | undefined => figureOfUnits(units);
