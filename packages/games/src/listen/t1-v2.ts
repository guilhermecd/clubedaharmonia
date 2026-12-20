/**
 * T1 · O som, version 2.0 (sheet `docs/trilha/T1-o-som/revisao-v2.0/FICHA.md` and its
 * `CONFIGURACAO.yaml`): the families of questions and the recipe of each level. Built part by part
 * (plan in `docs/implementacao-v2/fase-5-t1.md`); the active version of T1 stays 1.0
 * (`listen/draw.ts`) until the owner switches it on.
 *
 * Rules of the sheet kept here:
 * - every question that needs listening plays once to its end before the answers open
 *   (`mustHear`), counts only with the sound on (`soundRequired`), gives every sound the same time
 *   on the screen (`evenTiming`), and is answered by choosing and then "Pronto" (`confirm`);
 * - pitches inside Sol3–Dó6 (MIDI 55–84); no note name, octave, hertz, decibel or semitone on the
 *   screen: they are inside the sounds only;
 * - levels are relative, in dB below the comfortable reference (0 dB), never above it, and never
 *   a sound pressure (not calibrated);
 * - each question changes only what it asks about: the same source, length and level for the
 *   pitch questions; the same length, number of attacks and level for both classes of CL, CP, CT;
 * - the right answer's place is balanced by number of options (`drawLevel`); families with fixed
 *   options (CL, AR) reach a place by choosing which content is right, never by reordering.
 *
 * The parameters (0.65 s a note, the gaps in semitones, the patterns of CL) are the sheet's
 * starting values, not calibrated: they wait for the listening validation.
 *
 * Competencies: one per family, as the YAML gives it (`families.<id>.competency`); CC is
 * conceptual (decision of 19/12/2026): it records C15 but never as listening.
 */
import { pick, shuffle } from '../random';
import { type DrawState, evenly, pickNew } from '../drawing';
import type { Move, SoundSequenceQuestion, StatementQuestion } from '../keyboard/questions';
import { type Family, type LevelSpec, withEvidence } from '../v2/rounds';
import { pitchName } from './draw';
import {
  type Instrument,
  type ListenOption,
  type ListenPrompt,
  type ListenQuestion,
  type Noise,
  type Sound,
  type SoundEvent,
  type SynthWave,
  type TextAnswer,
  gainOfDb,
  isNoiseWave,
} from './questions';

// ---- competencies

/** The competency of each family (YAML `families`). */
export const T1_FAMILY_COMPETENCIES: Readonly<Record<string, string>> = {
  CL: 'C15',
  CP: 'C15',
  CT: 'C15',
  CC: 'C15',
  AG: 'C01',
  AA: 'C01',
  AR: 'C01',
  ATG: 'C01',
  ATA: 'C01',
  ATM: 'C01',
  ATO: 'C01',
  DV: 'C02',
  DG: 'C02',
  DM: 'C02',
  DI: 'C02',
  DC: 'C02',
  DO: 'C02',
  TC: 'C03',
  TL: 'C03',
  TR: 'C03',
  TI: 'C03',
  TD: 'C03',
  TTM: 'C03',
  TTX: 'C03',
  TTI: 'C03',
  TO: 'C03',
  IF: 'C04',
  IW: 'C04',
  IR: 'C04',
  II: 'C04',
  IE: 'C04',
  B2: 'C05',
  B4: 'C05',
  BR: 'C05',
  BD: 'C05',
  BT: 'C05',
  BC: 'C05',
  X1: 'C16',
  X2: 'C16',
};

/** The competency of each objective (YAML `competency` of each level; O21 is transversal). */
export const T1_OBJECTIVE_COMPETENCIES: Readonly<Record<string, readonly string[]>> = {
  'T1-O01': ['C15'],
  'T1-O02': ['C01'],
  'T1-O03': ['C01'],
  'T1-O04': ['C01'],
  'T1-O05': ['C01'],
  'T1-O06': ['C01'],
  'T1-O07': ['C02'],
  'T1-O08': ['C02'],
  'T1-O09': ['C02'],
  'T1-O10': ['C02'],
  'T1-O11': ['C03'],
  'T1-O12': ['C03'],
  'T1-O13': ['C03'],
  'T1-O14': ['C04'],
  'T1-O15': ['C04'],
  'T1-O16': ['C04'],
  'T1-O17': ['C05'],
  'T1-O18': ['C05'],
  'T1-O19': ['C05'],
  'T1-O20': ['C16'],
  'T1-O22': ['C16'],
};

/** A family that records its competency (and only it): the YAML's, also its upper bound. */
const recording = (family: Family): Family => {
  const competency = T1_FAMILY_COMPETENCIES[family.id];
  if (!competency) throw new Error(`T1 family ${family.id} has no competency`);
  return withEvidence({ ...family, possibleCompetencies: [competency] }, [competency]);
};

// ---- sounds

/** Sol3 and Dó6 (MIDI), the range of the sheet. */
export const T1_LOWEST = 55;
export const T1_HIGHEST = 84;

/** The comfortable reference: 0 dB. Every level is at or below it. */
export const REFERENCE_DB = 0;

/** Seconds a note of the pitch questions lasts (sheet: "~0,65 s por nota"). */
export const PITCH_NOTE_SECONDS = 0.65;

const event = (fields: Omit<SoundEvent, 'gain'> & { levelDb?: number }): SoundEvent => {
  const levelDb = fields.levelDb ?? REFERENCE_DB;
  return { ...fields, levelDb, gain: gainOfDb(levelDb) };
};

/** One note of a source, at the reference level unless said. */
export function tone(
  midi: number,
  source: Instrument | SynthWave,
  duration: number,
  at = 0,
  levelDb = REFERENCE_DB,
): SoundEvent {
  const pitch = pitchName(midi);
  return source === 'piano' ||
    source === 'flute' ||
    source === 'guitar' ||
    source === 'violin' ||
    source === 'voice' ||
    source === 'xylophone'
    ? event({ at, duration, pitch, instrument: source, levelDb })
    : event({ at, duration, pitch, synth: source, levelDb });
}

/** A piano note of the pitch questions: the same length and level for all of them. */
export const pianoNote = (midi: number): Sound => ({ events: [tone(midi, 'piano', PITCH_NOTE_SECONDS)] });

/**
 * The questions of T1 v2.0 that need listening: heard to the end before answering, only with the
 * sound on, the same time for every sound on the screen, and choosing before "Pronto".
 */
function listening(
  state: DrawState,
  prompt: ListenPrompt,
  sounds: readonly Sound[],
  options: readonly ListenOption[],
  correctIndex: number,
  extra: Partial<ListenQuestion> = {},
): ListenQuestion {
  if (correctIndex < 0 || correctIndex >= options.length) throw new Error(`${prompt}: no right option`);
  return {
    kind: 'listen',
    index: state.index,
    prompt,
    sounds,
    options,
    correctIndex,
    mustHear: true,
    soundRequired: true,
    evenTiming: true,
    confirm: true,
    ...extra,
  };
}

const text = (value: TextAnswer): ListenOption => ({ kind: 'text', value });
const SOUND_OPTIONS: readonly TextAnswer[] = ['sound1', 'sound2', 'sound3'];
/** "Som 1", "Som 2" (and "Som 3"). */
const soundOptions = (count: number) => SOUND_OPTIONS.slice(0, count).map(text);

/** `wanted` placed at `at` among the others, in their order. */
const placeAt = <T>(others: readonly T[], wanted: T, at: number): T[] => [
  ...others.slice(0, at),
  wanted,
  ...others.slice(at),
];

// ---- T1.1 · sounds with and without a clear pitch (CL, CP, CT) and the sentences (CC)

/**
 * How a sound of CL, CP and CT goes in time. Both classes come in both patterns, so the class is
 * never told by the length or the number of attacks:
 * - `sustained`: one sound of 1.2 s;
 * - `struck`: 3 attacks, one every 0.4 s, each 0.35 s long (1.15 s in all).
 */
export type TimePattern = 'sustained' | 'struck';
export const CLASS_SECONDS = 1.2;
const STRIKES = 3;
const STRIKE_EVERY = 0.4;
const STRIKE_SECONDS = 0.35;

/**
 * Sources with a clear pitch, by pattern, with the range each one is heard well in (MIDI). Notes
 * held by a flute, a violin or a soft generated tone; notes struck on a piano or a xylophone (the
 * percussion with a pitch, sheet: "xilofone validado").
 */
const PITCHED: Readonly<Record<TimePattern, readonly { source: Instrument | SynthWave; range: [number, number] }[]>> = {
  sustained: [
    { source: 'flute', range: [60, 76] },
    { source: 'violin', range: [57, 76] },
    { source: 'triangle', range: [57, 79] },
  ],
  struck: [
    { source: 'piano', range: [57, 79] },
    { source: 'xylophone', range: [67, 84] },
  ],
};

/**
 * Sources without a clear pitch, by pattern: claps, shaker and güiro struck (VCSL); a generated
 * noise held (white, pink or brown). Ocean, ratchet, snare and bass drum stay out of the questions (sheet: exploration
 * only, until validated).
 */
const UNPITCHED_STRUCK: readonly Noise[] = ['claps', 'shaker', 'guiro'];

const NOISE_WAVES: readonly SynthWave[] = ['noise', 'pinkNoise', 'brownNoise'];

/**
 * A sound of one class in one pattern; the source drawn among those of the class, never the same
 * sound twice in a round.
 */
export function classSound(state: DrawState, pitched: boolean, pattern: TimePattern): Sound {
  const strikes = (make: (at: number) => SoundEvent): Sound => ({
    events: Array.from({ length: STRIKES }, (_, i) => make(i * STRIKE_EVERY)),
  });
  if (pitched) {
    const choices = PITCHED[pattern].flatMap(({ source, range }) =>
      Array.from({ length: range[1] - range[0] + 1 }, (_, i) => ({ source, midi: range[0] + i })),
    );
    const { source, midi } = pickNew(state, choices, (c) => `class:${pattern}:${c.source}:${c.midi}`);
    if (pattern === 'sustained') return { events: [tone(midi, source, CLASS_SECONDS)] };
    return strikes((at) => tone(midi, source, STRIKE_SECONDS, at));
  }
  if (pattern === 'sustained') {
    const synth = pickNew(state, NOISE_WAVES, (w) => `class:noise:${w}`);
    return { events: [event({ at: 0, duration: CLASS_SECONDS, synth })] };
  }
  const noise = pickNew(state, UNPITCHED_STRUCK, (n) => `class:struck:${n}`);
  return strikes((at) => event({ at, duration: STRIKE_SECONDS, noise }));
}

/** True when a sound of CL, CP or CT has a clear pitch. */
export const hasClearPitch = (sound: Sound): boolean =>
  sound.events.every((e) => e.pitch !== undefined && !isNoiseWave(e.synth));

const PATTERNS: readonly TimePattern[] = ['sustained', 'struck'];

/** CL · "Você percebe uma nota bem definida neste som?": one sound; 2 of each class in a round, each class held once and struck once. */
const CL: Family = {
  id: 'CL',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  // the class is the answer (options in a fixed order): 2 and 2 in the 4 questions of O01; the
  // one CL of a review (O21, O22) alternates by round (with n = 1 it was always "with pitch")
  positions: (random, n, round) =>
    shuffle(
      random,
      Array.from({ length: n }, (_, i) => (i + round) % 2),
    ),
  draw: ({ state, want }) => {
    const pitched = want === 0;
    // each class once held and once struck, so neither class has a length of its own
    const sound = classSound(state, pitched, evenly(state, `CL:pattern:${pitched}`, PATTERNS));
    return listening(state, 't1HasPitch', [sound], [text('withPitch'), text('withoutPitch')], want);
  },
};

/** CP · two sounds, one of each class; the class asked alternates in the round. */
const CP: Family = {
  id: 'CP',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const askWith = evenly(state, 'CP:ask', [true, false]);
    const pattern = evenly(state, 'CP:pattern', PATTERNS);
    const asked = classSound(state, askWith, pattern);
    const other = classSound(state, !askWith, pattern);
    const prompt = askWith ? 't1WhichWithPitch' : 't1WhichWithoutPitch';
    return listening(state, prompt, placeAt([other], asked, want), soundOptions(2), want);
  },
};

/** CT · three sounds, two of a class and one of the other: "o único com / sem nota bem definida". */
const CT: Family = {
  id: 'CT',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const askWith = evenly(state, 'CT:ask', [true, false]);
    const pattern = evenly(state, 'CT:pattern', PATTERNS);
    const only = classSound(state, askWith, pattern);
    const others = [classSound(state, !askWith, pattern), classSound(state, !askWith, pattern)];
    const prompt = askWith ? 't1OnlyWithPitch' : 't1OnlyWithoutPitch';
    return listening(state, prompt, placeAt(others, only, want), soundOptions(3), want);
  },
};

/**
 * The sentences of CC, original texts of the Clube (decision 7 of 19/12/2026; review in
 * `docs/implementacao-v2/fase-5-t1.md`): each pair has a right sentence and a wrong one about the
 * same idea. Their words are in `packages/i18n` (`statements.<pair>.a` and `.b`); which of the two
 * is right is only here, so the ids sent to the screen never tell it.
 */
export const STATEMENT_PAIRS: Readonly<Record<string, 'a' | 'b'>> = {
  clapsAndPiano: 'a',
  notAllPercussion: 'b',
  xylophone: 'a',
  noPitchInMusic: 'b',
  shaker: 'b',
  byEar: 'a',
  softOrLoud: 'a',
  bothInOneSong: 'b',
  clapsAreMusic: 'a',
  flute: 'b',
};

/** The id of the right sentence of a pair (`flute.b`). */
export const rightStatement = (pair: string): string => `${pair}.${STATEMENT_PAIRS[pair]}`;

/** CC · "Qual frase está certa sobre os sons?": two sentences, one right; no sound. */
const CC: Family = {
  id: 'CC',
  game: 'lightning',
  options: 2,
  modality: 'conceptual',
  draw: ({ state, want }): StatementQuestion => {
    const pair = pickNew(state, Object.keys(STATEMENT_PAIRS), (p) => `CC:${p}`);
    const right = rightStatement(pair);
    const wrong = `${pair}.${STATEMENT_PAIRS[pair] === 'a' ? 'b' : 'a'}`;
    return { kind: 'statement', index: state.index, options: placeAt([wrong], right, want), correctIndex: want };
  },
};

// ---- T1.2 · grave and agudo (AG, AA, AR)

/** Gaps in semitones of O02 to O05 (sheet: 12–19, 7–9, 3–4, 2). */
export const PITCH_GAPS: Readonly<Record<string, readonly [number, number]>> = {
  'T1-O02': [12, 19],
  'T1-O03': [7, 9],
  'T1-O04': [3, 4],
  'T1-O05': [2, 2],
};

/**
 * Two distinct piano notes `gap` semitones apart inside Sol3–Dó6: the lower one varies from
 * question to question (registers vary), never the same pair twice in a round.
 */
export function pitchPair(state: DrawState, [minGap, maxGap]: readonly [number, number]): [number, number] {
  const gaps = Array.from({ length: maxGap - minGap + 1 }, (_, i) => minGap + i);
  const pairs = gaps.flatMap((gap) =>
    Array.from({ length: T1_HIGHEST - gap - T1_LOWEST + 1 }, (_, i): [number, number] => [
      T1_LOWEST + i,
      T1_LOWEST + i + gap,
    ]),
  );
  return pickNew(state, pairs, ([low, high]) => `pair:${low}-${high}`);
}

/** AG and AA · "Qual som é mais grave?" / "mais agudo?": the one asked at `want`. */
const lowOrHigh = (id: 'AG' | 'AA', gaps: readonly [number, number]): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [low, high] = pitchPair(state, gaps);
    const [asked, other] = id === 'AG' ? [low, high] : [high, low];
    const sounds = placeAt([pianoNote(other)], pianoNote(asked), want);
    return listening(state, id === 'AG' ? 't1Lower' : 't1Higher', sounds, soundOptions(2), want);
  },
});

/** AR · "O segundo som é mais grave ou mais agudo?": options in that order; `want` 0 = the second is lower. */
const secondPitch = (gaps: readonly [number, number]): Family => ({
  id: 'AR',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [low, high] = pitchPair(state, gaps);
    const sounds = want === 0 ? [pianoNote(high), pianoNote(low)] : [pianoNote(low), pianoNote(high)];
    return listening(state, 't1SecondPitch', sounds, [text('secondLower'), text('secondHigher')], want);
  },
});

// ---- T1.2 N5 · three pitches (ATG, ATA, ATM, ATO)

/** Gaps between neighbouring pitches of three (sheet: "≥3 semitons, inicialmente 3–7"). */
export const TRIPLE_GAPS: readonly [number, number] = [3, 7];

/** Three distinct piano notes, lowest first, with gaps of 3 to 7 semitones; never the same three in a round. */
export function pitchTriple(state: DrawState): [number, number, number] {
  const [min, max] = TRIPLE_GAPS;
  const triples: [number, number, number][] = [];
  for (let low = T1_LOWEST; low <= T1_HIGHEST; low++) {
    for (let a = min; a <= max; a++) {
      for (let b = min; b <= max; b++) if (low + a + b <= T1_HIGHEST) triples.push([low, low + a, low + a + b]);
    }
  }
  return pickNew(state, triples, (t) => `triple:${t.join('-')}`);
}

/**
 * ATG, ATA, ATM · three sounds, the one asked at `want`; the other two in any order, so the time
 * order varies. ATM asks for the middle pitch, which is the second sound heard only when `want`
 * is 1 (a third of the time): never told by the order.
 */
const ofThree = (id: 'ATG' | 'ATA' | 'ATM'): Family => ({
  id,
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [low, middle, high] = pitchTriple(state);
    const asked = id === 'ATG' ? low : id === 'ATA' ? high : middle;
    const others = shuffle(
      state.random,
      [low, middle, high].filter((p) => p !== asked),
    );
    const prompt = id === 'ATG' ? 't1Lowest' : id === 'ATA' ? 't1Highest' : 't1Middle';
    return listening(state, prompt, placeAt(others.map(pianoNote), pianoNote(asked), want), soundOptions(3), want);
  },
});

/** The orders of three cards that are not already from the lowest: heard in order, nothing is told. */
const UNSORTED: readonly (readonly [number, number, number])[] = [
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** The flags of a question of T1 v2.0 built by sounds (as `listening`). */
const HEARD = { mustHear: true, soundRequired: true, evenTiming: true } as const;

/**
 * ATO · "Organize os três sons do mais grave ao mais agudo.": 3 cards that look the same; card `i`
 * plays the `i`-th sound. The cards never come already in order, and their orders are spread over
 * the round.
 */
const ATO: Family = {
  id: 'ATO',
  game: 'sequence',
  modality: 'auditory',
  draw: ({ state }): SoundSequenceQuestion => {
    const sorted = pitchTriple(state);
    // the pitch of each card: card i has the sorted pitch shown[i]
    const shown = evenly(state, 'ATO:order', UNSORTED);
    const sounds = shown.map((rank) => pianoNote(sorted[rank]!));
    // the card of each place, from the lowest
    const answer = [0, 1, 2].map((rank) => shown.indexOf(rank));
    return { kind: 'soundSequence', index: state.index, ask: 'pitchOrder', sounds, places: 3, answer, ...HEARD };
  },
};

// ---- T1.3 · the way of the sound (DV, DG, DM, DI, DC, DO)

/** Seconds from one note of a melody to the next: the note (0.65 s) and a short silence. */
export const MELODY_STEP = 0.75;

/** A melody of piano notes, each one as long and as loud as the others; a repeated note is struck again. */
export const melody = (midis: readonly number[]): Sound => ({
  events: midis.map((m, i) => tone(m, 'piano', PITCH_NOTE_SECONDS, i * MELODY_STEP)),
});

/** The sign of each move: 1 up, 0 the same, -1 down. */
export const signsOf = (midis: readonly number[]) => midis.slice(1).map((m, i) => Math.sign(m - midis[i]!));

/**
 * Pitches for some moves (1, 0, -1), from a start that keeps them in the range; each move up or
 * down of 3 or 4 semitones (`steps`), or of `gap` when given. Never the same melody twice.
 */
export function pitchesFor(state: DrawState, signs: readonly number[], steps: readonly [number, number]): number[] {
  for (let tries = 0; tries < 200; tries++) {
    const sizes = signs.map(() => steps[0] + Math.floor(state.random() * (steps[1] - steps[0] + 1)));
    const offsets = signs.reduce<number[]>((acc, sign, i) => [...acc, acc[i]! + sign * sizes[i]!], [0]);
    const low = T1_LOWEST - Math.min(...offsets);
    const high = T1_HIGHEST - Math.max(...offsets);
    if (low > high) continue;
    const start = low + Math.floor(state.random() * (high - low + 1));
    const midis = offsets.map((o) => start + o);
    const key = `melody:${midis.join('-')}`;
    if (state.used.has(key)) continue;
    state.used.add(key);
    return midis;
  }
  throw new Error(`no melody for ${signs.join(',')}`);
}

/** The drawing of some moves: one dot per note, from the same start (0), up 1, the same, or down 1. */
export const contourOf = (signs: readonly number[]): number[] =>
  signs.reduce<number[]>((acc, sign, i) => [...acc, acc[i]! + sign], [0]);

/**
 * Drawings of several sets of moves on one scale: every one starts at the same height (so the start
 * tells nothing), and all lie at 0 or above.
 */
const contours = (sets: readonly (readonly number[])[]): ListenOption[] => {
  const drawn = sets.map(contourOf);
  const lowest = Math.min(...drawn.flat());
  return drawn.map((heights) => ({ kind: 'contour', value: heights.map((h) => h - lowest) }));
};

/** DV · "O som subiu ou desceu?": two notes 12–19 semitones apart; options Subiu, Desceu; `want` 0 = up. */
const DV: Family = {
  id: 'DV',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [low, high] = pitchPair(state, PITCH_GAPS['T1-O02']!);
    const notes = want === 0 ? [low, high] : [high, low];
    return listening(state, 't1Direction', [melody(notes)], [text('up'), text('down')], want);
  },
};

/** DG · "Qual desenho representa o caminho?": two notes, two opposite drawings; the right one at `want`. */
const DG = (gaps: readonly [number, number]): Family => ({
  id: 'DG',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [low, high] = pitchPair(state, gaps);
    const up = evenly(state, 'DG:way', [true, false]);
    const sign = up ? 1 : -1;
    const options = contours(placeAt([[-sign]], [sign], want));
    return listening(state, 't1PathTwo', [melody(up ? [low, high] : [high, low])], options, want);
  },
});

/** DM · "Qual desenho mostra a sequência?": three notes going one way (3–4 semitones each); up or down drawn. */
const DM: Family = {
  id: 'DM',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const sign = evenly(state, 'DM:way', [1, -1]);
    const notes = pitchesFor(state, [sign, sign], [3, 4]);
    const options = contours(placeAt([[-sign, -sign]], [sign, sign], want));
    return listening(state, 't1PathThree', [melody(notes)], options, want);
  },
};

/**
 * DI · "O segundo som ficou mais grave, igual ou mais agudo?": two notes, the same or 3–4 semitones
 * apart. Options in that order (low before high, the rule of the project); `want` is the class.
 */
const DI: Family = {
  id: 'DI',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  // the class is the answer (options in a fixed order): about a third of each
  draw: ({ state, want }) => {
    const sign = want - 1;
    const notes = pitchesFor(state, [sign], [3, 4]);
    const options = [text('secondLower'), text('equal'), text('secondHigher')];
    return listening(state, 't1Compare', [melody(notes)], options, want);
  },
};

/** The kinds of paths of O10 (sheet: monotonic, a turn each way, and a repeated note). */
type PathKind = 'monotonic' | 'upDown' | 'downUp' | 'repeat';
const PATH_KINDS: readonly PathKind[] = ['monotonic', 'upDown', 'downUp', 'repeat'];

/** Every set of `moves` moves, each up, the same or down. */
const allSigns = (moves: number): number[][] =>
  moves === 0 ? [[]] : allSigns(moves - 1).flatMap((rest) => [1, 0, -1].map((s) => [s, ...rest]));

/** The kind of a set of moves. */
export function pathKind(signs: readonly number[]): PathKind | undefined {
  if (signs.every((s) => s === 0)) return undefined;
  if (signs.includes(0)) return 'repeat';
  if (signs.every((s) => s === signs[0])) return 'monotonic';
  return signs[0] === 1 ? 'upDown' : 'downUp';
}

/** A set of moves of a kind, drawn among all of them. */
const signsOfKind = (state: DrawState, kind: PathKind, moves: number): number[] =>
  pickNew(
    state,
    allSigns(moves).filter((s) => pathKind(s) === kind),
    (s) => `path:${s.join(',')}`,
  );

/**
 * DC · "Qual desenho mostra todos os movimentos?": 3 or 4 notes (2 and 4 questions in a round),
 * three different drawings with the same start and the same number of moves; one is right, and at
 * least one wrong one goes the same way in the first move.
 */
const DC: Family = {
  id: 'DC',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const notes = evenly(state, 'DC:notes', [3, 4, 4]);
    const signs = signsOfKind(state, evenly(state, 'DC:kind', PATH_KINDS), notes - 1);
    const others = allSigns(notes - 1).filter((s) => s.join() !== signs.join());
    const sameStart = pick(
      state.random,
      others.filter((s) => s[0] === signs[0]),
    );
    // both distractors keep the first move (sheet: "at least one"; CONFERENCIA: every target has
    // two): with only one, "one of the two that start alike" was right 1 in 2, without listening
    const third = pick(
      state.random,
      others.filter((s) => s[0] === signs[0] && s.join() !== sameStart.join()),
    );
    const options = contours(placeAt(shuffle(state.random, [sameStart, third]), signs, want));
    return listening(state, 't1PathAll', [melody(pitchesFor(state, signs, [3, 4]))], options, want);
  },
};

/** The arrows of DO, in the sheet's order (↗, →, ↘). */
export const MOVES: readonly Move[] = ['up', 'same', 'down'];

/** DO · "Monte o caminho de cada som até o próximo.": an arrow for each move, from a bank of 3 (2 with 3 notes, 2 with 4). */
const DO: Family = {
  id: 'DO',
  game: 'sequence',
  modality: 'auditory',
  draw: ({ state }): SoundSequenceQuestion => {
    const notes = evenly(state, 'DO:notes', [3, 4]);
    const signs = signsOfKind(state, evenly(state, 'DO:kind', PATH_KINDS), notes - 1);
    const answer = signs.map((s) => MOVES.indexOf(s === 1 ? 'up' : s === 0 ? 'same' : 'down'));
    return {
      kind: 'soundSequence',
      index: state.index,
      ask: 'path',
      sounds: [melody(pitchesFor(state, signs, [3, 4]))],
      arrows: MOVES,
      places: notes - 1,
      answer,
      ...HEARD,
    };
  },
};

// ---- T1.4 · how long (TC, TL, TR, TI, TD, TTM, TTX, TTI, TO) and T1.5 · how strong (IF, IW, IR, II, IE)

/**
 * The sustained sound of length and strength (D1): a triangle wave made in the app, with the
 * pitch, the length, the level and the envelope each set on its own; no decay, so it ends where
 * its length says (not a piano note fading).
 */
export const SUSTAINED: SynthWave = 'triangle';

/** Pitches of length and strength: Lá3 to Mi5, one per question, never the same twice in a round. */
export const STEADY_LOWEST = 57;
export const STEADY_HIGHEST = 76;
const steadyPitch = (state: DrawState): number =>
  pickNew(
    state,
    Array.from({ length: STEADY_HIGHEST - STEADY_LOWEST + 1 }, (_, i) => STEADY_LOWEST + i),
    (midi) => `steady:${midi}`,
  );

/** One sustained note; with `endLevelDb`, its level goes there in a straight line of dB (IE). */
export function sustained(midi: number, seconds: number, levelDb = REFERENCE_DB, endLevelDb?: number): Sound {
  const note = tone(midi, SUSTAINED, seconds, 0, levelDb);
  return { events: [endLevelDb === undefined ? note : { ...note, endLevelDb }] };
}

/** Pairs of lengths in seconds, shorter first (sheet: O11 big and varied, O12 twice as long). */
export const LENGTH_PAIRS: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  'T1-O11': [
    [0.5, 2],
    [0.6, 1.8],
    [0.4, 1.6],
    [0.5, 1.5],
    [0.7, 2.1],
  ],
  'T1-O12': [
    [0.5, 1],
    [0.6, 1.2],
    [0.75, 1.5],
    [0.9, 1.8],
    [1, 2],
  ],
};

/** Three lengths of O13, shortest first. */
export const LENGTH_TRIOS: readonly (readonly [number, number, number])[] = [
  [0.5, 1, 2],
  [0.4, 0.8, 1.6],
  [0.6, 1.2, 2.4],
  [0.5, 0.75, 1.5],
];

/** A pair of the objective, each about as often as the others, and the pitch of the question. */
const lengthPair = (state: DrawState, objective: string): [number, number, number] => {
  const [short, long] = evenly(state, `lengths:${objective}`, LENGTH_PAIRS[objective]!);
  return [short, long, steadyPitch(state)];
};

/** TC and TL · "Qual som dura menos?" / "dura mais?": the one asked at `want`; same pitch and level. */
const shortOrLong = (id: 'TC' | 'TL', objective: string): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [short, long, midi] = lengthPair(state, objective);
    const [asked, other] = id === 'TC' ? [short, long] : [long, short];
    const sounds = placeAt([sustained(midi, other)], sustained(midi, asked), want);
    return listening(state, id === 'TC' ? 't1Shorter' : 't1Longer', sounds, soundOptions(2), want);
  },
});

/** TR · "O segundo som durou menos ou mais?": `want` 0 = the second is shorter. */
const secondLength = (objective: string): Family => ({
  id: 'TR',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [short, long, midi] = lengthPair(state, objective);
    const order = want === 0 ? [long, short] : [short, long];
    const options = [text('lastedLess'), text('lastedMore')];
    return listening(
      state,
      't1SecondLength',
      order.map((s) => sustained(midi, s)),
      options,
      want,
    );
  },
});

/**
 * TI · "O segundo som durou menos, igual ou mais?": the class is the answer (fixed options); the
 * same length is one of the pair's, the same sound twice.
 */
const TI: Family = {
  id: 'TI',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [short, long, midi] = lengthPair(state, 'T1-O12');
    const same = evenly(state, 'ti:same', [short, long]);
    const order = want === 0 ? [long, short] : want === 1 ? [same, same] : [short, long];
    const options = [text('lastedLess'), text('equal'), text('lastedMore')];
    return listening(
      state,
      't1CompareLength',
      order.map((s) => sustained(midi, s)),
      options,
      want,
    );
  },
};

/**
 * TD · "Qual desenho combina com a duração dos sons?": two drawings of bars from the same start,
 * the one heard and its opposite; only different lengths. Which comes first varies.
 */
const TD: Family = {
  id: 'TD',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [short, long, midi] = lengthPair(state, 'T1-O12');
    const heard = evenly(state, 'td:order', [
      [short, long],
      [long, short],
    ]);
    const bars = (value: readonly number[]): ListenOption => ({ kind: 'bars', value });
    const options = placeAt([bars([...heard].reverse())], bars(heard), want);
    return listening(
      state,
      't1LengthBars',
      heard.map((s) => sustained(midi, s)),
      options,
      want,
    );
  },
};

/** TTM, TTX, TTI · three lengths, the one asked at `want`; the other two in any order. */
const ofThreeLengths = (id: 'TTM' | 'TTX' | 'TTI'): Family => ({
  id,
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [short, middle, long] = evenly(state, 'trios', LENGTH_TRIOS);
    const midi = steadyPitch(state);
    const asked = id === 'TTM' ? short : id === 'TTX' ? long : middle;
    const others = shuffle(
      state.random,
      [short, middle, long].filter((s) => s !== asked),
    );
    const prompt = id === 'TTM' ? 't1Shortest' : id === 'TTX' ? 't1Longest' : 't1MiddleLength';
    const sounds = placeAt(
      others.map((s) => sustained(midi, s)),
      sustained(midi, asked),
      want,
    );
    return listening(state, prompt, sounds, soundOptions(3), want);
  },
});

/** TO · "Organize os três sons do mais curto ao mais longo.": as ATO, with lengths. */
const TO: Family = {
  id: 'TO',
  game: 'sequence',
  modality: 'auditory',
  draw: ({ state }) => {
    const sorted = evenly(state, 'trios', LENGTH_TRIOS);
    const midi = steadyPitch(state);
    const shown = evenly(state, 'to:order', UNSORTED);
    const question: SoundSequenceQuestion = {
      kind: 'soundSequence',
      index: state.index,
      ask: 'lengthOrder',
      sounds: shown.map((rank) => sustained(midi, sorted[rank]!)),
      places: 3,
      answer: [0, 1, 2].map((rank) => shown.indexOf(rank)),
      ...HEARD,
    };
    return question;
  },
};

/** Seconds a sound of IF, IW, IR and II lasts, and of IE (sheet: "~2 s"). */
export const LOUDNESS_SECONDS = 1;
export const SWELL_SECONDS = 2;

/**
 * Base levels, in dB relative to the comfortable reference (never above it): the louder sound
 * of a pair is at the base, the softer one `gap` dB under it. Relative levels, not sound pressure.
 */
export const BASE_LEVELS_DB: readonly number[] = [0, -3, -6];

/** The gaps in dB: 12 for a big contrast (O14, IE), 6 for a smaller one (O15). */
export const LOUDNESS_GAPS_DB: Readonly<Record<string, number>> = { 'T1-O14': 12, 'T1-O15': 6, 'T1-O16': 12 };

const loudnessPair = (state: DrawState, objective: string) => {
  const base = evenly(state, `base:${objective}`, BASE_LEVELS_DB);
  const midi = steadyPitch(state);
  const at = (levelDb: number) => sustained(midi, LOUDNESS_SECONDS, levelDb);
  return { loud: at(base), soft: at(base - LOUDNESS_GAPS_DB[objective]!), base: at(base) };
};

/** IF and IW · "Qual som é mais forte?" / "mais fraco?": same sound, pitch and length. */
const loudOrSoft = (id: 'IF' | 'IW', objective: string): Family => ({
  id,
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { loud, soft } = loudnessPair(state, objective);
    const [asked, other] = id === 'IF' ? [loud, soft] : [soft, loud];
    return listening(
      state,
      id === 'IF' ? 't1Louder' : 't1Softer',
      placeAt([other], asked, want),
      soundOptions(2),
      want,
    );
  },
});

/** IR · "O segundo som é mais forte ou mais fraco?": options in that order; `want` 0 = the second is louder. */
const IR: Family = {
  id: 'IR',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { loud, soft } = loudnessPair(state, 'T1-O14');
    const sounds = want === 0 ? [soft, loud] : [loud, soft];
    return listening(state, 't1SecondLoudness', sounds, [text('louder'), text('softer')], want);
  },
};

/** II · "O segundo som é mais fraco, igual ou mais forte?": 6 dB or the same sound twice. */
const II: Family = {
  id: 'II',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const { loud, soft, base } = loudnessPair(state, 'T1-O15');
    const sounds = want === 0 ? [loud, soft] : want === 1 ? [base, base] : [soft, loud];
    return listening(state, 't1CompareLoudness', sounds, [text('softer'), text('equal'), text('louder')], want);
  },
};

/**
 * IE · "O som ficou mais forte, mais fraco ou continuou igual?": one sustained sound of 2 s whose
 * level goes up 12 dB, down 12 dB or stays (at the louder end of the ramps), never above the base.
 */
const IE: Family = {
  id: 'IE',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const base = evenly(state, 'base:T1-O16', BASE_LEVELS_DB);
    const midi = steadyPitch(state);
    const low = base - LOUDNESS_GAPS_DB['T1-O16']!;
    const [from, to] = want === 0 ? [low, base] : want === 1 ? [base, low] : [base, base];
    const sound = sustained(midi, SWELL_SECONDS, from, from === to ? undefined : to);
    const options = [text('gotLouder'), text('gotSofter'), text('stayedSame')];
    return listening(state, 't1Swell', [sound], options, want);
  },
};

// ---- T1.6 · timbre (B2, B4, BR, BD, BT, BC)

/** The four sources of T1.6, in the order of the options (the sheet's: piano, flauta, violão, violino). */
export const T1_SOURCES: readonly Instrument[] = ['piano', 'flute', 'guitar', 'violin'];
/** The two of O17. */
const FIRST_SOURCES: readonly Instrument[] = ['piano', 'flute'];

/** Dó4 to Dó5: where the four samples all play (sheet: "registro comum"). */
export const TIMBRE_LOWEST = 60;
export const TIMBRE_HIGHEST = 72;

/** Seconds of each note of a timbre melody, and between their starts: the same rhythm everywhere. */
export const TIMBRE_NOTE_SECONDS = 0.5;
export const TIMBRE_STEP = 0.6;

/**
 * The melodies of T1.6, original, in two banks that never cross (D10):
 * - teaching: the card, O17 and O18 (3 notes);
 * - transfer: only O19 (3 to 5 notes), "banco reservado para transferência".
 */
export const TEACHING_MOTIFS: readonly (readonly number[])[] = [
  [60, 64, 67],
  [67, 65, 64],
  [62, 64, 62],
  [64, 67, 65],
  [65, 62, 60],
];
export const TRANSFER_MELODIES: readonly (readonly number[])[] = [
  [65, 67, 69, 67],
  [69, 67, 64, 65, 67],
  [62, 65, 64],
  [67, 69, 72, 69, 67],
  [71, 69, 67, 69],
  [60, 62, 65, 64, 62],
];

/** A melody of the bank on a source, in the common rhythm, at the reference level. */
export const motifOn = (midis: readonly number[], source: Instrument): Sound => ({
  events: midis.map((m, i) => tone(m, source, TIMBRE_NOTE_SECONDS, i * TIMBRE_STEP)),
});

const bankOf = (transfer: boolean) => (transfer ? TRANSFER_MELODIES : TEACHING_MOTIFS);
/** A melody of the bank not yet heard with these sources in the round (`tag`). */
const motifFrom = (state: DrawState, transfer: boolean, tag: string) =>
  pickNew(state, bankOf(transfer), (m) => `motif:${tag}:${m.join('-')}`);
const transferFlag = (transfer: boolean): Partial<ListenQuestion> => (transfer ? { transfer: true } : {});
const figure = (value: Instrument): ListenOption => ({ kind: 'instrument', value });

/**
 * B2 and B4 · "Que instrumento você ouviu?": the options are the sources in a fixed order, so the
 * source heard is the answer (`want`); a melody of the level's bank.
 */
const whichSource = (id: 'B2' | 'B4', transfer = false): Family => {
  const sources = id === 'B2' ? FIRST_SOURCES : T1_SOURCES;
  return {
    id,
    game: 'listen',
    options: sources.length,
    modality: 'auditory',
    draw: ({ state, want }) =>
      listening(
        state,
        't1WhichInstrument',
        [motifOn(motifFrom(state, transfer, sources[want]!), sources[want]!)],
        sources.map(figure),
        want,
        transferFlag(transfer),
      ),
  };
};

/**
 * BR · "Qual som é do mesmo instrumento que a referência?": the reference, then two sounds with
 * the same melody (one of the reference's source, one of another). The reference plays another
 * melody, so the same recording is never the clue; nor pitch or rhythm between the two.
 */
const sameAsReference = (sources: readonly Instrument[], transfer: boolean): Family => ({
  id: 'BR',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const source = evenly(state, `br:${transfer}`, sources);
    const other = pick(
      state.random,
      sources.filter((s) => s !== source),
    );
    const second = motifFrom(state, transfer, `br:${source}-${other}`);
    const first = pick(
      state.random,
      bankOf(transfer).filter((m) => m !== second),
    );
    const options = placeAt([motifOn(second, other)], motifOn(second, source), want);
    return listening(state, 't1SameAsReference', [motifOn(first, source), ...options], soundOptions(2), want, {
      reference: true,
      ...transferFlag(transfer),
    });
  },
});

/** BD · "Qual som é de um instrumento diferente dos outros dois?": one melody, the same notes on all three. */
const BD: Family = {
  id: 'BD',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [same, other] = shuffle(state.random, T1_SOURCES) as [Instrument, Instrument];
    const midis = motifFrom(state, false, `bd:${same}-${other}`);
    const sounds = placeAt([motifOn(midis, same), motifOn(midis, same)], motifOn(midis, other), want);
    return listening(state, 't1OtherInstrument', sounds, soundOptions(3), want);
  },
};

/**
 * Pairs of made waves for BT: a smooth one and a bright one, never named. Their levels are evened
 * by `SYNTH_TRIM_DB` on the screen (perceived loudness, still to validate by ear).
 */
export const TIMBRE_CONTRASTS: readonly (readonly [SynthWave, SynthWave])[] = [
  ['sine', 'sawtooth'],
  ['triangle', 'square'],
  ['sine', 'square'],
  ['triangle', 'sawtooth'],
];
export const BT_SECONDS = 1;

/**
 * BT · "Qual dos três sons tem uma característica de timbre diferente?": one pitch and length,
 * two of one wave and one of another; which wave is the odd one varies.
 */
const BT: Family = {
  id: 'BT',
  game: 'listen',
  options: 3,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const [a, b] = evenly(state, 'bt:pair', TIMBRE_CONTRASTS);
    const [twice, once] = evenly(state, 'bt:odd', [
      [a, b],
      [b, a],
    ]);
    const midi = pickNew(
      state,
      Array.from({ length: TIMBRE_HIGHEST - TIMBRE_LOWEST + 1 }, (_, i) => TIMBRE_LOWEST + i),
      (m) => `bt:${m}`,
    );
    const at = (wave: SynthWave): Sound => ({ events: [tone(midi, wave, BT_SECONDS)] });
    return listening(state, 't1OtherTimbre', placeAt([at(twice!), at(twice!)], at(once!), want), soundOptions(3), want);
  },
};

/** BC · "Qual dos dois sons foi feito pelo [instrumento]?": two sources, the one asked among them. */
const BC: Family = {
  id: 'BC',
  game: 'listen',
  options: 2,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const asked = evenly(state, 'bc', T1_SOURCES);
    const other = pick(
      state.random,
      T1_SOURCES.filter((s) => s !== asked),
    );
    const midis = motifFrom(state, false, `bc:${asked}-${other}`);
    const sounds = placeAt([motifOn(midis, other)], motifOn(midis, asked), want);
    return listening(state, 't1MadeBy', sounds, soundOptions(2), want, { instrument: asked });
  },
};

// ---- T1.7 · what changed (X1, X2) and the reviews

/** The four properties, in the order of the options (sheet: Altura, Duração, Intensidade, Timbre). */
export const PROPERTIES: readonly TextAnswer[] = ['propPitch', 'propDuration', 'propIntensity', 'propTimbre'];
const ALL_WAVES: readonly SynthWave[] = ['sine', 'triangle', 'square', 'sawtooth'];

/** One sustained note with every parameter given (X1, X2). */
const madeSound = (wave: SynthWave, midi: number, seconds: number, levelDb: number): Sound => ({
  events: [tone(midi, wave, seconds, 0, levelDb)],
});

/** A pitch moved `gap` semitones up or down from a base that leaves room for it in Sol3–Dó6. */
function movedPitch(state: DrawState, key: string, [minGap, maxGap]: readonly [number, number]): [number, number] {
  const up = evenly(state, `${key}:up`, [true, false]);
  const gap = minGap + Math.floor(state.random() * (maxGap - minGap + 1));
  const base = STEADY_LOWEST + Math.floor(state.random() * (STEADY_HIGHEST - STEADY_LOWEST + 1));
  const moved = up ? base + gap : base - gap;
  // keep both inside Sol3–Dó6
  const shift = moved > T1_HIGHEST ? T1_HIGHEST - moved : moved < T1_LOWEST ? T1_LOWEST - moved : 0;
  return [base + shift, moved + shift];
}

/** Seconds of the sounds of X1 that do not change in length; X1's lengths 2 to 4 times apart. */
export const X1_SECONDS = 0.8;
export const X1_SHORT: readonly number[] = [0.4, 0.5];
export const X1_RATIOS: readonly number[] = [2, 3, 4];

/**
 * X1 · "O que mudou de um som para o outro?": two sustained sounds, one property changed (the
 * class is the answer, the options in a fixed order); the others the same in both. Pitch 7–12
 * semitones, length 2–4 times, strength 12 dB, timbre a smooth wave against a bright one; the way
 * of each change alternates.
 */
const X1: Family = {
  id: 'X1',
  game: 'listen',
  options: 4,
  modality: 'auditory',
  draw: ({ state, want }) => {
    const changed = PROPERTIES[want]!;
    const [wave, otherWave] =
      changed === 'propTimbre'
        ? evenly(
            state,
            'x1:timbre',
            TIMBRE_CONTRASTS.flatMap(([a, b]) => [[a, b] as const, [b, a] as const]),
          )
        : (() => {
            const w = evenly(state, 'x1:wave', ALL_WAVES);
            return [w, w] as const;
          })();
    const [midi, otherMidi] =
      changed === 'propPitch'
        ? movedPitch(state, 'x1:pitch', [7, 12])
        : (() => {
            const m = steadyPitch(state);
            return [m, m] as const;
          })();
    let seconds: [number, number] = [X1_SECONDS, X1_SECONDS];
    if (changed === 'propDuration') {
      const short = pick(state.random, X1_SHORT);
      const long = short * pick(state.random, X1_RATIOS);
      seconds = evenly(state, 'x1:longer', [true, false]) ? [short, long] : [long, short];
    }
    const base = evenly(state, 'x1:base', BASE_LEVELS_DB);
    let levels: [number, number] = [base, base];
    if (changed === 'propIntensity') {
      levels = evenly(state, 'x1:louder', [true, false]) ? [base - 12, base] : [base, base - 12];
    }
    const sounds = [
      madeSound(wave, midi, seconds[0], levels[0]),
      madeSound(otherWave, otherMidi, seconds[1], levels[1]),
    ];
    return listening(state, 't1WhatChanged', sounds, PROPERTIES.map(text), want);
  },
};

/** The pairs of X2 (sheet: altura/duração, altura/intensidade, duração/intensidade), as option indexes. */
export const X2_PAIRS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

/**
 * X2 · "Quais duas características mudaram?": one sustained wave, two of pitch (7–9 semitones),
 * length (0.6 / 1.2 s) and strength (12 dB) changed together, the third the same; exactly two
 * chosen. Every pair comes in a round of 4 and the way of each change alternates.
 */
const X2: Family = {
  id: 'X2',
  game: 'listen',
  modality: 'auditory',
  draw: ({ state }) => {
    const pair = evenly(state, 'x2:pair', X2_PAIRS);
    const [midi, otherMidi] = pair.includes(0) ? movedPitch(state, 'x2:pitch', [7, 9]) : [steadyPitch(state), 0];
    const seconds: [number, number] = pair.includes(1)
      ? evenly(state, 'x2:longer', [true, false])
        ? [0.6, 1.2]
        : [1.2, 0.6]
      : [1, 1];
    const base = evenly(state, 'x2:base', BASE_LEVELS_DB);
    const levels: [number, number] = pair.includes(2)
      ? evenly(state, 'x2:louder', [true, false])
        ? [base - 12, base]
        : [base, base - 12]
      : [base, base];
    const sounds = [
      sustained(midi, seconds[0], levels[0]),
      sustained(pair.includes(0) ? otherMidi : midi, seconds[1], levels[1]),
    ];
    return listening(state, 't1TwoChanged', sounds, PROPERTIES.slice(0, 3).map(text), pair[0], {
      choose: 2,
      correctSet: [...pair],
    });
  },
};

// ---- levels

/** A level: its objective, the YAML's competency for it, and its recipe. */
function level(objective: string, recipe: LevelSpec['recipe'], extra: Partial<LevelSpec> = {}): LevelSpec {
  return {
    objective,
    objectiveCompetencies: T1_OBJECTIVE_COMPETENCIES[objective] ?? [],
    originCompetencies: T1_OBJECTIVE_COMPETENCIES,
    // each family records its own competency
    evidencedByAll: [],
    recipe,
    ...extra,
  };
}

const pitchLevel = (objective: string) => {
  const gaps = PITCH_GAPS[objective]!;
  return level(objective, [
    { family: recording(lowOrHigh('AG', gaps)), id: 'AG', count: 4 },
    { family: recording(lowOrHigh('AA', gaps)), id: 'AA', count: 4 },
    { family: recording(secondPitch(gaps)), id: 'AR', count: 2 },
  ]);
};

/** The levels of T1 in version 2.0 built so far, part by part. */
export const T1_V2: Readonly<Record<string, readonly LevelSpec[]>> = {
  'T1.1': [
    level('T1-O01', [
      { family: recording(CL), id: 'CL', count: 4 },
      { family: recording(CP), id: 'CP', count: 2 },
      { family: recording(CT), id: 'CT', count: 2 },
      { family: recording(CC), id: 'CC', count: 2 },
    ]),
  ],
  'T1.2': [
    ...['T1-O02', 'T1-O03', 'T1-O04', 'T1-O05'].map(pitchLevel),
    level('T1-O06', [
      { family: recording(ofThree('ATG')), id: 'ATG', count: 3 },
      { family: recording(ofThree('ATA')), id: 'ATA', count: 2 },
      { family: recording(ofThree('ATM')), id: 'ATM', count: 2 },
      { family: recording(ATO), id: 'ATO', count: 3 },
    ]),
  ],
  'T1.3': [
    level('T1-O07', [
      { family: recording(DV), id: 'DV', count: 4 },
      { family: recording(DG(PITCH_GAPS['T1-O02']!)), id: 'DG', count: 6 },
    ]),
    level('T1-O08', [
      { family: recording(DG(PITCH_GAPS['T1-O04']!)), id: 'DG', count: 4 },
      { family: recording(DM), id: 'DM', count: 6 },
    ]),
    // the sheet's exception: one family for the whole level (YAML varietyException)
    level('T1-O09', [{ family: recording(DI), id: 'DI', count: 10 }], { allowLongRuns: true }),
    level('T1-O10', [
      { family: recording(DC), id: 'DC', count: 6 },
      { family: recording(DO), id: 'DO', count: 4 },
    ]),
  ],
  'T1.4': [
    level('T1-O11', [
      { family: recording(shortOrLong('TC', 'T1-O11')), id: 'TC', count: 4 },
      { family: recording(shortOrLong('TL', 'T1-O11')), id: 'TL', count: 4 },
      { family: recording(secondLength('T1-O11')), id: 'TR', count: 2 },
    ]),
    level('T1-O12', [
      { family: recording(TI), id: 'TI', count: 6 },
      { family: recording(TD), id: 'TD', count: 4 },
    ]),
    level('T1-O13', [
      { family: recording(ofThreeLengths('TTM')), id: 'TTM', count: 3 },
      { family: recording(ofThreeLengths('TTX')), id: 'TTX', count: 2 },
      { family: recording(ofThreeLengths('TTI')), id: 'TTI', count: 2 },
      { family: recording(TO), id: 'TO', count: 3 },
    ]),
  ],
  'T1.5': [
    level('T1-O14', [
      { family: recording(loudOrSoft('IF', 'T1-O14')), id: 'IF', count: 4 },
      { family: recording(loudOrSoft('IW', 'T1-O14')), id: 'IW', count: 4 },
      { family: recording(IR), id: 'IR', count: 2 },
    ]),
    level('T1-O15', [
      { family: recording(II), id: 'II', count: 6 },
      { family: recording(loudOrSoft('IF', 'T1-O15')), id: 'IF', count: 2 },
      { family: recording(loudOrSoft('IW', 'T1-O15')), id: 'IW', count: 2 },
    ]),
    // the sheet's exception: one family for the whole level (YAML varietyException)
    level('T1-O16', [{ family: recording(IE), id: 'IE', count: 10 }], { allowLongRuns: true }),
  ],
  'T1.6': [
    level('T1-O17', [
      { family: recording(whichSource('B2')), id: 'B2', count: 4 },
      { family: recording(sameAsReference(FIRST_SOURCES, false)), id: 'BR', count: 4 },
      { family: recording(BT), id: 'BT', count: 2 },
    ]),
    level('T1-O18', [
      { family: recording(whichSource('B4')), id: 'B4', count: 6 },
      { family: recording(BC), id: 'BC', count: 2 },
      { family: recording(BD), id: 'BD', count: 2 },
    ]),
    level('T1-O19', [
      { family: recording(whichSource('B4', true)), id: 'B4', count: 6 },
      { family: recording(sameAsReference(T1_SOURCES, true)), id: 'BR', count: 4 },
    ]),
  ],
  'T1.7': [
    // the sheet's exception: one family for the whole level (YAML varietyException)
    level('T1-O20', [{ family: recording(X1), id: 'X1', count: 10 }], { allowLongRuns: true }),
    // review: each item keeps the conditions and the competency of its objective of origin
    level('T1-O21', [
      { family: recording(CL), id: 'CL', count: 1, origin: 'T1-O01' },
      { family: recording(lowOrHigh('AG', PITCH_GAPS['T1-O04']!)), id: 'AG', count: 1, origin: 'T1-O04' },
      { family: recording(DO), id: 'DO', count: 1, origin: 'T1-O10' },
      { family: recording(shortOrLong('TC', 'T1-O11')), id: 'TC', count: 1, origin: 'T1-O11' },
      { family: recording(II), id: 'II', count: 1, origin: 'T1-O15' },
      { family: recording(whichSource('B4', true)), id: 'B4', count: 1, origin: 'T1-O19' },
      { family: recording(X1), id: 'X1', count: 1, origin: 'T1-O20' },
      { family: recording(ATO), id: 'ATO', count: 1, origin: 'T1-O06' },
      { family: recording(DC), id: 'DC', count: 1, origin: 'T1-O10' },
      { family: recording(TO), id: 'TO', count: 1, origin: 'T1-O13' },
    ]),
    level('T1-O22', [
      { family: recording(X2), id: 'X2', count: 4 },
      { family: recording(CL), id: 'CL', count: 1, origin: 'T1-O01' },
      { family: recording(lowOrHigh('AA', PITCH_GAPS['T1-O05']!)), id: 'AA', count: 1, origin: 'T1-O05' },
      { family: recording(DO), id: 'DO', count: 1, origin: 'T1-O10' },
      { family: recording(shortOrLong('TL', 'T1-O11')), id: 'TL', count: 1, origin: 'T1-O11' },
      { family: recording(II), id: 'II', count: 1, origin: 'T1-O15' },
      { family: recording(whichSource('B4', true)), id: 'B4', count: 1, origin: 'T1-O19' },
    ]),
  ],
};
