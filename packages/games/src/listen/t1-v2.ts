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
import { shuffle } from '../random';
import { type DrawState, evenly, pickNew } from '../drawing';
import type { StatementQuestion } from '../keyboard/questions';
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
  // the class is the answer (options in a fixed order): 2 and 2 in the 4 questions of O01
  positions: (random, n) =>
    shuffle(
      random,
      Array.from({ length: n }, (_, i) => i % 2),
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
  'T1.2': ['T1-O02', 'T1-O03', 'T1-O04', 'T1-O05'].map(pitchLevel),
};
