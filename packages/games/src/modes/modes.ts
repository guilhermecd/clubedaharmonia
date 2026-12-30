import { type Clef, toScientificPitch } from '@clube/theory';
import { MAX_TYPE_RUN, MAX_YES_NO } from '../drawing';
import { seededRandom, shuffle } from '../random';
import {
  type PartLevel,
  type PlannedQuestion,
  isYesNo,
  longestRun,
  noteAsked,
  questionType,
  rightAnswerKey,
} from '../keyboard/rounds';
import { type TrailAnswer, type TrailQuestion, missedCard, missedNote } from '../keyboard/questions';
import { optionKey } from '../listen/questions';
import { findStage } from '../trail/stages';
import { TRAIL_RULES, type Stage, type TrailGame } from '../trail/types';
import { drawEvidencedRound, drawTrailRound, isPlayableSubstage, levelSpec, levelsOf } from '../v2';
import { evidenceOf } from '../v2/rounds';

/**
 * The other ways to play, besides the trail: Treino livre, Desafio do dia and Revisão dos
 * erros. They reuse the questions of the trail parts and never move the student on the trail.
 */

/** Games a student can choose in Treino livre (a review part mixes them, so it is not one). */
export const PRACTICE_GAMES = [
  'find',
  'lightning',
  'listen',
  'spot',
  'pairs',
  'place',
  'sequence',
  'fill',
] as const satisfies readonly TrailGame[];
export type PracticeGame = (typeof PRACTICE_GAMES)[number];

/** The parts of a stage that use a game, as their main one or not, and that the app can play. */
export function partsWithGame(stage: Stage, game: TrailGame): string[] {
  return stage.substages
    .filter((s) => (s.game === game || s.extraGames?.includes(game)) && s.assetsReady && isPlayableSubstage(s.id))
    .map((s) => s.id);
}

/**
 * True when a level of a part has questions of a game (its recipe or a variant of it): a part
 * may use a game only from a later level (T8.2 builds the formula from its level 2), so the game
 * is not there yet for who has reached only the first one.
 */
export function levelHasGame(substage: string, level: number, game: TrailGame): boolean {
  const spec = levelSpec(substage, level);
  if (!spec) return true;
  return [spec.recipe, ...(spec.variants ?? [])].some((recipe) => recipe.some((line) => line.family.game === game));
}

/** The games of Treino livre a stage of a trail has (playable parts only). */
export function practiceGamesOf(stageId: string, trail: readonly Stage[]): PracticeGame[] {
  const stage = findStage(stageId, trail);
  if (!stage) return [];
  return PRACTICE_GAMES.filter((g) => partsWithGame(stage, g).length > 0);
}

/**
 * The levels a Treino livre round of one part draws from: every level the student has reached
 * there, all of them for a part already done. Each level of a part keeps its own objective (T1.2
 * goes from grave/agudo to the order of several sounds), so the last level alone would leave the
 * first ones out; one entry per level gives each the same share of the 10 questions.
 */
export function partPracticeLevels(substage: string, reachedLevel: number, done: boolean): PartLevel[] {
  const levels = levelsOf(substage);
  const top = done ? levels : Math.min(Math.max(reachedLevel, 1), levels);
  return Array.from({ length: top }, (_, i) => ({ substage, level: i + 1 }));
}

/** Trail rounds drawn per part, at most, to fill its share of a Treino livre round. */
const MIXED_DRAWS = 4;
/** Orders tried until a Treino livre round keeps the rules of every round. */
const MIXED_TRIES = 200;

/**
 * 10 questions drawn from several parts (Treino livre): each part gets the same share (when 10
 * does not divide, one more to some of them, turning with the seed), drawn from the recipes of its level, so the questions
 * are the trail's own. With a `game`, only questions of that game come. The round keeps the same
 * type at most 3 times in a row (unless every question has one type), the same right answer at
 * most 3, the same note at most 2 and Sim/Não at most 2, as far as the parts allow. The same
 * parts, game and seed always give the same round.
 */
export function drawMixedRound(parts: readonly PartLevel[], seed: number, game?: TrailGame): PlannedQuestion[] {
  const random = seededRandom(seed);
  const pools = parts
    .map((part, p) => {
      const pool: PlannedQuestion[] = [];
      for (let r = 0; r < MIXED_DRAWS && pool.length < TRAIL_RULES.questionsPerRound; r++) {
        const drawn = drawEvidencedRound(part.substage, part.level, seedFromText(`${seed}:${p}:${r}`), r);
        for (const q of drawn) {
          if (game && q.game !== game) continue;
          pool.push({ ...part, question: q.question, evidence: evidenceOf(q) });
        }
      }
      return pool;
    })
    .filter((pool) => pool.length > 0);
  if (pools.length === 0) throw new Error('A mixed round needs at least one part with questions of this game');
  // when 10 does not divide, the extra questions go to parts (or levels) that turn with the seed,
  // never always to the first ones (a part of 3 levels would always give its level 1 four)
  const extra = TRAIL_RULES.questionsPerRound % pools.length;
  const first = Math.floor(random() * pools.length);
  const shares = pools.map(
    (_, i) =>
      Math.floor(TRAIL_RULES.questionsPerRound / pools.length) +
      ((i - first + pools.length) % pools.length < extra ? 1 : 0),
  );
  let round: PlannedQuestion[] = [];
  for (let tries = 0; tries < MIXED_TRIES; tries++) {
    const chosen = pools.flatMap((pool, i) => {
      const mixed = shuffle(random, pool);
      // a part with fewer questions than its share repeats them in another order
      return Array.from({ length: shares[i]! }, (_, k) => mixed[k % mixed.length]!);
    });
    round = shuffle(random, chosen).map((q, index) => ({ ...q, question: { ...q.question, index } }));
    if (keepsRoundRules(round.map((q) => q.question))) break;
  }
  return round;
}

/** The rules every round keeps (see `drawMixedRound`). */
function keepsRoundRules(questions: readonly TrailQuestion[]): boolean {
  const types = questions.map(questionType);
  return (
    (new Set(types).size === 1 || longestRun(types) <= MAX_TYPE_RUN) &&
    longestRun(questions.map(rightAnswerKey)) <= 3 &&
    longestRun(questions.map(noteAsked)) <= 2 &&
    questions.filter(isYesNo).length <= MAX_YES_NO
  );
}

/**
 * What a question is about, to group errors in the Revisão: one item per part and subject,
 * whatever the type of the question. Touching the Mi, telling which lit key is the Mi and
 * naming it are the same item, `note:E`.
 */
export function questionTarget(q: TrailQuestion, answer?: TrailAnswer): string {
  switch (q.kind) {
    // the first note missed
    case 'pairs': {
      const card = q.cards[missedCard(q.matches, answer)]!;
      return `${staffOf(card)}:${toScientificPitch(card.note)}`;
    }
    case 'sequence':
      // a sequence without a staff (V5, A4) keeps the treble subject it always had
      return `${staffOf('clefSign' in q ? q : {})}:${toScientificPitch(q.notes[missedNote(q.answer, answer)]!)}`;
    case 'keySequence': {
      // the first key missed
      const keys = answer && 'keys' in answer ? answer.keys : [];
      const missed = Math.max(
        0,
        q.targets.findIndex((key, i) => keys[i] !== key),
      );
      return `${staffOf(q)}:${toScientificPitch(q.notes[missed]!)}`;
    }
    case 'place':
      // T12: a chord written
      if (q.prompt.type === 'chord') return 'place:chord';
      return `${staffOf(q)}:${noteAsked(q)}`;
    case 'staff':
    case 'spot':
      return `${staffOf(q)}:${noteAsked(q)}`;
    // the note of a sameNote is on the treble clef, or on `clefSign` (T4 v2.0)
    case 'sameNote':
      return `${staffOf(q)}:${noteAsked(q)}`;
    // T1 v2.0 (CC): the right sentence is the subject
    case 'statement':
      return `statement:${q.options[q.correctIndex]}`;
    // T5: what is asked about a duration (its part and level make the Revisão subject, see `reviewTarget`)
    case 'rhythm':
      return `rhythm:${q.prompt.type}`;
    case 'rhythmSpot':
      return `rhythmSpot:${q.options[0]!.type}`;
    case 'rhythmPairs':
    case 'fill':
    case 'rhythmSequence':
      return q.kind;
    // T6: what is asked about the bar (its part and level make the Revisão subject)
    case 'meter':
      return `meter:${q.ask}`;
    // T7: what is asked (its part and level make the Revisão subject, see `reviewTarget`)
    case 'pitch':
      return `pitch:${q.ask}`;
    // T10: what is asked about the interval (its part and level make the Revisão subject)
    case 'noteInterval':
      return `noteInterval:${q.ask}`;
    case 'chord':
      return `chord:${q.ask}`;
    case 'notePairs':
    case 'pathSequence':
      return q.kind;
    // T8: what is built (its part and level make the Revisão subject)
    case 'scaleSequence':
      return `scaleSequence:${q.ask}`;
    // T9: what is written or linked (its part and level make the Revisão subject)
    case 'keySignature':
    case 'keyPairs':
      return `${q.kind}:${q.ask}`;
    // T1 v2.0: what was built (the order or the arrows), never a note
    case 'soundSequence':
      return `soundSequence:${q.ask}:${q.answer.join('-')}`;
    case 'staffText':
      return `${staffOf(q)}:${noteAsked(q) ?? q.notes.map(toScientificPitch).join('-')}`;
    case 'name': {
      const answer = q.options[q.correctIndex];
      const st = q.stimulus;
      if (st.type === 'key') return `note:${answer}`;
      return `name:${st.type}:${st.type === 'after' || st.type === 'before' ? `${st.letter}:` : ''}${answer}`;
    }
    case 'keyChoice':
      return q.letter ? `note:${q.letter}` : `find:group:${q.options[q.correctIndex]}`;
    case 'find': {
      const p = q.prompt;
      if (p.type === 'staff' || p.type === 'staffPair') return `${staffOf(p)}:${noteAsked(q)}`;
      if (p.type === 'group' || p.type === 'inside') return `find:${p.type}:${p.size}`;
      if (p.type === 'neighbor') return `find:neighbor:${p.side}:${p.size}`;
      // T7: a key reached from another, a path, a note in a bar
      if (
        p.type === 'move' ||
        p.type === 'spelled' ||
        p.type === 'cancel' ||
        p.type === 'path' ||
        p.type === 'measure' ||
        // T8: a scale built on the keyboard, any key of a scale in a stretch
        p.type === 'scalePath' ||
        p.type === 'inScale' ||
        // T9: notes read under a key signature
        p.type === 'keyStaff' ||
        // T10: an arrival from a distance, a class or a sound
        p.type === 'semitones' ||
        p.type === 'interval' ||
        p.type === 'heard' ||
        // T11: a degree of a scale
        p.type === 'scaleDegree' ||
        // T12: a chord built or heard
        p.type === 'chord' ||
        p.type === 'heardChord'
      ) {
        return `find:${p.type}`;
      }
      return `note:${noteAsked(q)}`;
    }
    case 'listen': {
      const right = q.options[q.correctIndex]!;
      if (right.kind === 'staff') return `listen:${q.prompt}:${right.value.map(toScientificPitch).join('-')}`;
      const value =
        right.kind === 'contour' || right.kind === 'names'
          ? right.value.join('-')
          : typeof right.value === 'object'
            ? optionKey(right)
            : right.value;
      return `listen:${q.prompt}:${value}`;
    }
  }
}

/**
 * The staff a subject is on. The treble clef has no name in it, as in every error recorded
 * before T4: `staff:D4`, and `staff:bass:D3`.
 */
const staffOf = (q: { readonly clefSign?: Clef }) => (q.clefSign === 'bass' ? 'staff:bass' : 'staff');

/** Staff questions answered with words that are about a note; the others are about the part. */
const ABOUT_A_NOTE: readonly string[] = ['isG', 'isNote', 'whichNote', 'whichLedger'];

/** A staff question whose subject is its part and level: places, clefs and comparisons. */
const isAboutPart = (q: TrailQuestion) => q.kind === 'staffText' && !ABOUT_A_NOTE.includes(q.ask);

/**
 * The subject of an error in the Revisão. For a note (keyboard, staff, before and after) it is
 * the note: `questionTarget`. For Ouça e responda the right answer ("Som 2", "Desceu") changes
 * at every draw and is not what the child must learn: the subject is the part and its level
 * (`listen:L3`); in T1.6 also the two instruments mixed up (`listen:L4:pair:piano:voice`).
 * The same for T3.1, T3.2, the stems and "Qual é a clave?" (`staff:L2`): "Linha" and "Nota 2" are not subjects either.
 */
export function reviewTarget(q: TrailQuestion, level: number, answer?: TrailAnswer): string {
  if (isAboutPart(q)) return `staff:L${level}`;
  // T5: the subject is the part and level ("rhythm:L2"): the figure asked changes at every draw
  if (isRhythmKind(q)) return `rhythm:L${level}`;
  // T7: distances, signs and spellings change at every draw: the subject is the part and level
  if (isPitchKind(q)) return `pitch:L${level}`;
  if (q.kind !== 'listen') return questionTarget(q, answer);
  const right = q.options[q.correctIndex]!;
  const chosen = answer && 'optionIndex' in answer ? q.options[answer.optionIndex] : undefined;
  if (right.kind === 'instrument' && chosen?.kind === 'instrument' && chosen.value !== right.value) {
    return `listen:L${level}:pair:${[right.value, chosen.value].sort().join(':')}`;
  }
  return `listen:L${level}`;
}

/** A Revisão subject that is a part and level (Ouça e responda, T3.1, T3.2), with the T1.6 pair if any. */
export interface PartSubject {
  readonly level: number;
  readonly pair?: readonly [string, string];
}

/** Reads a part-and-level subject from a review target; undefined for a note subject. */
export function partSubject(target: string): PartSubject | undefined {
  const match = /^(?:listen|staff|rhythm|pitch):L(\d+)(?::pair:([a-z]+):([a-z]+))?$/.exec(target);
  if (!match) return undefined;
  const level = Number(match[1]);
  return match[2] && match[3] ? { level, pair: [match[2], match[3]] } : { level };
}

/** An error on the Revisão list: its part, its subject and the question last missed. */
export interface ReviewSubject {
  readonly substage: string;
  readonly target: string;
  readonly question: TrailQuestion;
}

/**
 * A Revisão round: one new question per error, about the same subject but of any type, so the
 * child never learns "it was Som 2". The types are mixed as in every round, as far as the
 * errors allow. A subject no draw asks any more keeps the question that was missed.
 */
export function drawReviewRound(items: readonly ReviewSubject[], seed: number): PlannedQuestion[] {
  const random = seededRandom(seed);
  const round: PlannedQuestion[] = [];
  let yesNo = 0;
  items.forEach((item, index) => {
    const candidates = shuffle(random, questionsAbout(item, seed + index * 101));
    const lastTypes = round.slice(-MAX_TYPE_RUN).map((q) => questionType(q.question));
    const fits = candidates.filter((q) => {
      const type = questionType(q);
      const fourth = lastTypes.length === MAX_TYPE_RUN && lastTypes.every((t) => t === type);
      return !fourth && !(isYesNo(q) && yesNo >= MAX_YES_NO);
    });
    const question = fits[0] ?? candidates.find((q) => !isYesNo(q)) ?? item.question;
    if (isYesNo(question)) yesNo++;
    const level = partSubject(item.target)?.level ?? 1;
    round.push({ substage: item.substage, level, question: { ...question, index } });
  });
  return round;
}

/** Rounds drawn in search of questions about a subject, and how many more while none is found. */
const REVIEW_SEARCH = 12;
const REVIEW_SEARCH_MORE = 80;

/** Questions about a subject, one of each type found. */
function questionsAbout({ substage, target }: ReviewSubject, seed: number): TrailQuestion[] {
  if (!isPlayableSubstage(substage)) return [];
  const subject = partSubject(target);
  const levels = levelsOf(substage);
  const found = new Map<string, TrailQuestion>();
  for (let tries = 0; tries < (found.size > 0 ? REVIEW_SEARCH : REVIEW_SEARCH_MORE); tries++) {
    // a part-and-level subject stays on its level; a note comes from any level of the part
    const level = subject ? Math.min(subject.level, levels) : 1 + (tries % levels);
    for (const q of drawTrailRound(substage, level, seed + tries)) {
      // these are about several notes: the Revisão asks about one
      if (q.kind === 'pairs' || q.kind === 'sequence' || q.kind === 'keySequence') continue;
      if (subject ? isAbout(q, target, subject) : reviewTarget(q, level) === target && !namesOnKeys(q)) {
        found.set(questionType(q), q);
      }
    }
  }
  return [...found.values()];
}

function isAbout(q: TrailQuestion, target: string, subject: PartSubject): boolean {
  // a review part mixes games: only the ones with this kind of subject
  if (target.startsWith('staff:')) return isAboutPart(q);
  if (target.startsWith('rhythm:')) return isRhythmKind(q);
  if (target.startsWith('pitch:')) return isPitchKind(q);
  if (q.kind !== 'listen') return false;
  const { pair } = subject;
  if (!pair) return true;
  // the two instruments mixed up: one is heard and the other is there too
  const heard = q.sounds.map((s) => String(s.events[0]?.instrument));
  // "Que instrumento é?": the instruments are the options
  if (!q.options.every((o) => o.kind === 'instrument')) return pair.every((i) => heard.includes(i));
  const options = q.options.map((o) => String(o.value));
  return pair.includes(heard[0]!) && pair.every((i) => options.includes(i));
}

/** T5: the questions about durations that are not by ear (those are `listen`). */
const RHYTHM_KINDS: readonly string[] = ['rhythm', 'rhythmSpot', 'rhythmPairs', 'fill', 'rhythmSequence', 'meter'];
const isRhythmKind = (q: TrailQuestion) => RHYTHM_KINDS.includes(q.kind);

/** T7 prompts of Ache no instrumento about distances, signs, paths and bars. */
const T7_FIND_PROMPTS: readonly string[] = ['move', 'spelled', 'cancel', 'path', 'measure'];

/**
 * T7: the questions about distances, signs and spellings that are not by ear (those are `listen`)
 * nor the reading of one note on the staff (P2, a note subject as in T4).
 */
const isPitchKind = (q: TrailQuestion) =>
  q.kind === 'pitch' ||
  q.kind === 'notePairs' ||
  q.kind === 'pathSequence' ||
  (q.kind === 'find' && T7_FIND_PROMPTS.includes(q.prompt.type)) ||
  (q.kind === 'place' && Boolean(q.signs));

/** With the names written on the keys there is nothing to remember. */
const namesOnKeys = (q: TrailQuestion) => q.kind === 'find' && q.keyboard.labels;

/** A string to a positive 32-bit seed (FNV-1a). */
export function seedFromText(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash % 0x7ffffffe) + 1;
}

/** The seed of a class's Desafio do dia: the same for everyone in the class on that day. */
export function challengeSeed(classroomId: string, date: string): number {
  return seedFromText(`${classroomId}:${date}`);
}

/** "2026-12-13": the date in São Paulo, where the days of the app turn. */
export function saoPauloDate(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(at);
}
