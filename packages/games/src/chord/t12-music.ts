/**
 * T12.10: triads taken from a scale that is given, and chords in a stretch of music: heard, written with
 * their length, and told from the key. Nothing about functions, degrees or the whole harmonic field.
 */
import {
  type Clef,
  type MeterNote,
  type MinorForm,
  noteToText,
  type PitchedNote,
  sameNote,
  type ScaleMode,
  signOfAccidental,
  type Triad,
  TRIAD_CATALOG,
  TRIAD_QUALITIES,
  type TriadQuality,
  triadOf,
  midiOf,
  sameTriad,
} from '@clube/theory';
import { type DrawState, evenly, leastUsed, one } from '../drawing';
import { listenQuestion } from '../listen/listen-question';
import { nameKey } from '../pitch/names';
import type { NoteName } from '../pitch/questions';
import { shuffle } from '../random';
import type { MeterScore } from '../rhythm/meter-questions';
import { MINOR_SCALES, minorName, runOn } from '../scale/minor-scales';
import { scaleSequence } from '../scale/scale-sequence';
import { MAJOR_SCALES, scaleName, scaleRun } from '../scale/scales';
import type { ScaleItem } from '../scale/questions';
import type { Family } from '../v2/rounds';
import type { ChordOption } from './questions';
import { barsSound } from './sounds';
import { choice, family, lightning, QUALITY_WORDS } from './t12-common';
import {
  alteredBy,
  canonical,
  clefFor,
  firstOf,
  heardOctaves,
  layOut,
  nameOfNote,
  nextTriad,
  ofQuality,
  onStaff,
  type Pool,
  siblings,
  symbolOption,
} from './triads';

// ---- the scales triads are taken from

/** A scale given, with its seven names going up (the 8th is the 1st again). */
export interface HomeScale {
  readonly tonic: NoteName;
  readonly mode: ScaleMode;
  readonly notes: readonly PitchedNote[];
}

const MINOR_FORMS_GIVEN: readonly MinorForm[] = ['natural', 'harmonic', 'melodic'];
/** The scales of T8 and T11: five major, five minor in their three forms going up. */
export const HOME_SCALES: readonly HomeScale[] = [
  ...MAJOR_SCALES.map((id): HomeScale => ({ tonic: scaleName(id), mode: 'major', notes: scaleRun(id).slice(0, 7) })),
  ...MINOR_SCALES.flatMap((id) =>
    MINOR_FORMS_GIVEN.map((mode): HomeScale => ({ tonic: minorName(id), mode, notes: runOn(id, mode).slice(0, 7) })),
  ),
];

/** The note at a place of a scale, from 0, going on above the 8th. */
const placeOf = ({ notes }: HomeScale, place: number): PitchedNote => {
  const note = notes[place % 7]!;
  return place < 7 ? note : { ...note, octave: note.octave + 1 };
};

/** A triad of a scale: every other note from a place. */
export interface ScaleTriad {
  readonly home: HomeScale;
  /** The place of its root, from 0. */
  readonly place: number;
  readonly triad: Triad;
}

const homeKey = ({ tonic, mode }: HomeScale) => `${nameKey(tonic)}:${mode}`;

/** Every triad of the scales that is in the catalog. */
export const SCALE_TRIADS: readonly ScaleTriad[] = HOME_SCALES.flatMap((home) =>
  [0, 1, 2, 3, 4, 5, 6].flatMap((place) => {
    const triad = triadOf([place, place + 2, place + 4].map((p) => placeOf(home, p).note));
    if (!triad) return [];
    const { root, quality } = triad;
    return TRIAD_CATALOG.some((t) => sameTriad(t, triad)) ? [{ home, place, triad: { root, quality } }] : [];
  }),
);

/** The next triad of a scale: majors and the three minor forms in turn, then the scale and the place. */
function nextScaleTriad(state: DrawState, id: string, among: readonly ScaleTriad[]): ScaleTriad {
  const mode = leastUsed(state, id, 'mode', [...new Set(among.map((s) => s.home.mode))]);
  const inMode = among.filter((s) => s.home.mode === mode);
  const home = leastUsed(state, id, 'home', [...new Set(inMode.map((s) => homeKey(s.home)))]);
  const inHome = inMode.filter((s) => homeKey(s.home) === home);
  const place = leastUsed(
    state,
    id,
    'place',
    inHome.map((s) => s.place),
  );
  return inHome.find((s) => s.place === place)!;
}

/** The triad solved on the card of T12.10.N1: Sol maior from its 2nd note. */
export const isCardTriad = ({ home, place }: ScaleTriad): boolean =>
  home.mode === 'major' && home.tonic.letter === 'G' && place === 1;

const NOT_ON_CARD = SCALE_TRIADS.filter((s) => !isCardTriad(s));

/** TR64: the triad that starts on a note of a scale: the two others, among the names of the scale. */
export const TR64: Family = family('TR64', 'sequence', ({ state }) => {
  const { home, place } = nextScaleTriad(state, 'TR64', NOT_ON_CARD);
  const bank = home.notes.map((note): ScaleItem => ({ kind: 'name', note }));
  return scaleSequence(
    state,
    {
      ask: 'triadOfScale',
      direction: 'up',
      scale: home.tonic,
      mode: home.mode,
      slots: [bank[place]!, null, null],
      bank,
      reusable: true,
    },
    [bank[(place + 2) % 7]!, bank[(place + 4) % 7]!],
  );
});

/** A scale as shown: to its 8th note, or on to the last note of the triad. */
const scaleVisual = ({ home, place }: ScaleTriad, marked: readonly number[]) =>
  ({
    type: 'scale',
    tonic: home.tonic,
    mode: home.mode,
    notes: Array.from({ length: Math.max(8, place + 5) }, (_, p) => placeOf(home, p)),
    marked,
  }) as const;

/** TR65: the quality of three notes marked on a scale. */
export const TR65: Family = family(
  'TR65',
  'lightning',
  (input) => {
    const { state, want } = input;
    const taken = nextScaleTriad(
      state,
      'TR65',
      NOT_ON_CARD.filter((s) => s.triad.quality === TRIAD_QUALITIES[want]),
    );
    const marked = [taken.place, taken.place + 2, taken.place + 4];
    return lightning(input, 'qualityInScale', QUALITY_WORDS, want, { visual: scaleVisual(taken, marked) });
  },
  4,
  true,
);

/** TR66: the symbol of the triad that starts on the note marked. */
export const TR66: Family = family(
  'TR66',
  'lightning',
  (input) => {
    const { state } = input;
    const quality = evenly(state, 'TR66:quality', TRIAD_QUALITIES);
    const taken = nextScaleTriad(
      state,
      'TR66',
      NOT_ON_CARD.filter((s) => s.triad.quality === quality),
    );
    const { triad, home } = taken;
    const others = ofQuality(TRIAD_CATALOG, quality).filter(
      (t) => !sameNote(t.root, triad.root) && home.notes.some((n) => sameNote(n.note, t.root)),
    );
    const onRoot = firstOf(state, 2, siblings(triad));
    const wrong = [
      ...onRoot,
      ...firstOf(
        state,
        1,
        others,
        ofQuality(TRIAD_CATALOG, quality).filter((t) => !sameTriad(t, triad)),
      ),
    ];
    return choice(
      input,
      'symbolInScale',
      symbolOption(triad),
      wrong.map((t) => symbolOption(t)),
      {
        visual: scaleVisual(taken, [taken.place]),
      },
    );
  },
  4,
);

// ---- chords in a stretch

/** TR67: two bars, a chord in each, played twice: the symbol of one of them, its root told. */
export const TR67 = (pool: Pool): Family =>
  family(
    'TR67',
    'listen',
    ({ state, want }) => {
      const quality = evenly(state, 'TR67:quality', TRIAD_QUALITIES);
      const asked = nextTriad(
        state,
        'TR67',
        ofQuality(pool, quality).filter((t) => siblings(t).length >= 2),
      );
      const other = nextTriad(
        state,
        'TR67:other',
        ofQuality(pool, 'major', 'minor').filter((t) => !sameNote(t.root, asked.root)),
      );
      const bar = evenly(state, 'TR67:bar', [1, 2, 2]);
      const keys = (triad: Triad) => {
        const lay = (octave: number) => layOut(triad, 0, octave);
        return lay(one(state, heardOctaves([lay]))).map(midiOf);
      };
      const bars = bar === 1 ? [keys(asked), keys(other)] : [keys(other), keys(asked)];
      const options = firstOf(state, 2, siblings(asked));
      options.splice(want, 0, asked);
      return listenQuestion(
        state,
        'chordOfBar',
        [barsSound(bars)],
        options.map((t) => ({ kind: 'symbol', value: canonical(t) })),
        want,
        { chord: { root: nameOfNote(asked.root), bar } },
      );
    },
    3,
  );

/** The rests that complete a bar of 4/4 after a chord of so many beats. */
const WRITTEN: Readonly<Record<number, readonly Pick<MeterNote, 'figure' | 'rest' | 'dotted'>[]>> = {
  2: [
    { figure: 'half', rest: false },
    { figure: 'half', rest: true },
  ],
  3: [
    { figure: 'half', rest: false, dotted: true },
    { figure: 'quarter', rest: true },
  ],
  4: [{ figure: 'whole', rest: false }],
};

/** A bar of 4/4 with a chord of so many beats, every note with its own sign. */
export function chordBar(clef: Clef, notes: readonly PitchedNote[], beats: number): MeterScore {
  const [pitch, ...above] = notes;
  return {
    time: { beats: 4, unit: 4 },
    clef,
    notes: WRITTEN[beats]!.map((n) =>
      n.rest ? n : { ...n, pitch: pitch!, sign: signOfAccidental(pitch!.note.accidental), above },
    ),
    bars: [],
    end: 'final',
  };
}

/** TR68: the bar with the chord and the length asked for. Wrong: the bass, a note, the length. */
export const TR68 = (pool: Pool): Family =>
  family(
    'TR68',
    'lightning',
    (input) => {
      const { state } = input;
      const beats = evenly(state, 'TR68:beats', [2, 3, 4]);
      const inversion = evenly(state, 'TR68:inversion', [0, 1, 2] as const);
      const triad = nextTriad(state, 'TR68', pool);
      const clef = clefFor(state, 'TR68');
      const fits = (notes: readonly PitchedNote[]) => notes.every((n) => onStaff(n, clef));
      const bassless = ([0, 1, 2] as const).filter((i) => i !== inversion);
      const octaves = [2, 3, 4, 5].filter((o) => fits(layOut(triad, inversion, o)));
      const octave = one(state, octaves);
      const right = layOut(triad, inversion, octave);
      const otherBass = one(
        state,
        bassless.flatMap((i) => [octave - 1, octave, octave + 1].map((o) => layOut(triad, i, o)).filter(fits)),
      );
      const changed = [0, 1, 2]
        .flatMap((at) => alteredBy(right, at))
        .filter((notes) => fits(notes) && isTriadOnRoot(notes, triad));
      const otherBeats = one(
        state,
        [2, 3, 4].filter((b) => b !== beats),
      );
      const score = (notes: readonly PitchedNote[], long: number): ChordOption => ({
        kind: 'score',
        score: chordBar(clef, notes, long),
      });
      return choice(
        input,
        'realization',
        score(right, beats),
        [score(otherBass, beats), score(one(state, changed), beats), score(right, otherBeats)],
        { visual: { type: 'symbol', symbol: canonical(triad, inversion) }, beats },
      );
    },
    4,
  );

const isTriadOnRoot = (notes: readonly PitchedNote[], { root }: Triad): boolean => {
  const found = triadOf(notes.map((n) => n.note));
  return found !== undefined && sameNote(found.root, root);
};

/** The triads of a key, major or natural minor, that a stretch is written with. */
const chordsOf = (home: HomeScale): Triad[] =>
  SCALE_TRIADS.filter((s) => s.home === home && s.triad.quality !== 'dim').map((s) => s.triad);
const KEYS = HOME_SCALES.filter((h) => h.mode === 'major' || h.mode === 'natural');

/**
 * TR69: a stretch of symbols in a key and four sentences about one of them that is not on the tonic:
 * its root, the tonic, its quality, and that it changes the key (never true).
 */
export const TR69 = (pool: Pool): Family =>
  family(
    'TR69',
    'lightning',
    (input) => {
      const { state } = input;
      const said = evenly(state, 'TR69:fact', ['rootIs', 'tonicIs', 'qualityIs'] as const);
      const homeOf = leastUsed(state, 'TR69', 'home', KEYS.map(homeKey));
      const home = KEYS.find((h) => homeKey(h) === homeOf)!;
      const inKey = chordsOf(home).filter((t) => pool.some((p) => sameTriad(p, t)));
      const tonicChord = chordsOf(home).find((t) => sameNote(t.root, home.notes[0]!.note))!;
      const others = inKey.filter((t) => !sameTriad(t, tonicChord));
      const askedRoot = leastUsed(
        state,
        'TR69',
        'root',
        others.map((o) => noteToText(o.root)),
      );
      const asked = others.find((t) => noteToText(t.root) === askedRoot)!;
      const around = shuffle(
        state.random,
        others.filter((t) => !sameTriad(t, asked)),
      ).slice(0, 2);
      const marked = one(state, [1, 2]);
      const symbols = [tonicChord, ...around];
      symbols.splice(marked, 0, asked);
      const root = nameOfNote(asked.root);
      const otherQuality: TriadQuality = asked.quality === 'major' ? 'minor' : 'major';
      const facts = {
        rootIs: { kind: 'fact', fact: 'rootIs', name: said === 'rootIs' ? root : home.tonic },
        tonicIs: { kind: 'fact', fact: 'tonicIs', name: said === 'tonicIs' ? home.tonic : root },
        qualityIs: { kind: 'fact', fact: 'qualityIs', quality: said === 'qualityIs' ? asked.quality : otherQuality },
        setsKey: { kind: 'fact', fact: 'setsKey', name: root, quality: asked.quality },
      } as const satisfies Record<string, ChordOption>;
      const wrong = Object.values(facts).filter((f) => f.fact !== said);
      return choice(input, 'factOfExcerpt', facts[said], wrong, {
        visual: {
          type: 'excerpt',
          tonic: home.tonic,
          mode: home.mode,
          symbols: symbols.map((t) => canonical(t)),
          marked,
        },
      });
    },
    4,
  );
