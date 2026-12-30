import {
  T7_BETWEEN_PAIRS_SECONDS,
  T8_BETWEEN_SECONDS,
  attacksSound,
  passageSound,
  runSound,
  type KeyStaff,
  type KeyboardView,
  type MeterScore,
  type Sound,
  levelSpec,
  levelsOf,
  pairSound,
  pathSound,
} from '@clube/games';
import {
  type Clef,
  type Letter,
  type MeterNote,
  type Note,
  type PrintedSign,
  effectivePitches,
  keyOfSymbols,
  keySignatureOf,
  keySymbols,
  type PitchedNote,
  parsePitchedNote,
  pitchedNote,
  timeSignature,
} from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { noteName } from '../../game-text/note-name';
import { keyStaffLabel } from '../../game-text/keysig-text';
import { visualLabel } from '../../game-text/pitch-text';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';
import { MeterScoreView, PianoKeyboard, Staff } from '../molecules';
import { chordVisualLabel } from '../../game-text/chord-text';
import { scoreLabel } from '../../game-text/meter-text';
import { intervalVisualLabel } from '../../game-text/interval-text';
import { type CardPair, T10_DRAWN } from './interval-cards';
import { type CardChord, T12_DRAWN } from './chord-cards';
import { T11_DRAWN } from './minor-scale-cards';

/** A keyboard of 8 white keys from a note, with keys lit (no names on the keys). */
const keys = (first: string, lit: number[]): KeyboardView => ({
  first: pitchedNote(first[0] as Letter, Number(first[1])),
  whiteKeys: 8,
  labels: false,
  lit,
});

/** A written note of a bar: its place, its figure and the sign printed before it. */
const at = (place: string, figure: MeterNote['figure'], sign: PrintedSign = 'none', tie = false): MeterNote => ({
  figure,
  rest: false,
  pitch: pitchedNote(place[0] as Letter, Number(place[1])),
  sign,
  ...(tie ? { tie: true } : {}),
});

/**
 * T9: the notes of the staves drawn, one every 500 ms (400 ms each), as the questions play them: each
 * pitch read from its staff by the rule of `packages/theory` (key signature, local sign, octave), so
 * what sounds is always what is drawn.
 */
const staffAttacks = (...staves: KeyStaff[]): Sound =>
  attacksSound(staves.flatMap((s) => effectivePitches([s.notes], keyOfSymbols(s.signs, s.clef))));

/** Two pairs one after the other, with the silence the sheet proposes between them (450 ms). */
const twoPairs = (a: Sound, b: Sound): Sound => {
  const shift = Math.max(...a.events.map((e) => e.at + e.duration)) + T7_BETWEEN_PAIRS_SECONDS;
  return { events: [...a.events, ...b.events.map((e) => ({ ...e, at: e.at + shift }))] };
};

/** T8: two runs one after the other, with the silence between sounds of the sheet (600 ms). */
const twoRuns = (a: readonly number[], b: readonly number[]): Sound => {
  const first = runSound(a);
  const shift = Math.max(...first.events.map((e) => e.at + e.duration)) + T8_BETWEEN_SECONDS;
  return { events: [...first.events, ...runSound(b).events.map((e) => ({ ...e, at: e.at + shift }))] };
};

/** The keys of the five major scales of T8, from the tonic to its octave. */
const C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72];
const G_MAJOR = [67, 69, 71, 72, 74, 76, 78, 79];
const D_MAJOR = [62, 64, 66, 67, 69, 71, 73, 74];
const F_MAJOR = [65, 67, 69, 70, 72, 74, 76, 77];
const BB_MAJOR = [58, 60, 62, 63, 65, 67, 69, 70];
const down = (keys: readonly number[]) => [...keys].reverse();

/** T9: the key signature of a major scale ("G", "Bb"). */
const keyOf = (tonic: string): Note[] =>
  keySignatureOf({ letter: tonic[0] as Letter, accidental: tonic[1] === 'b' ? -1 : 0 });

/** T9: a staff with the key signature of a major scale and isolated notes ("F4", "F4n": a bequadro). */
const keyStaff = (tonic: string, clef: Clef, notes: string[] = []): KeyStaff => ({
  clef,
  signs: keySymbols(keyOf(tonic), clef),
  notes: notes.map((n) => ({
    letter: n[0] as Letter,
    octave: Number(n[1]),
    sign: ({ n: 'natural', s: 'sharp', b: 'flat' } as const)[n[2] as 'n' | 's' | 'b'] ?? 'none',
  })),
});

/** T9: bars written under the key signature of a major scale; the sound is played from the score. */
const keyScore = (tonic: string, clef: Clef, beats: 2 | 3 | 4, notes: MeterNote[], bars: number[]): MeterScore => ({
  time: timeSignature(beats),
  clef,
  notes,
  bars,
  end: 'final',
  key: keySymbols(keyOf(tonic), clef),
});
/** T9: a card with staves that also plays them. */
const withSound = (drawing: { keyStaves: KeyStaff[] }): CardDrawing => ({
  ...drawing,
  sound: () => staffAttacks(...drawing.keyStaves),
});
const scoreDrawing = (tonic: string, score: MeterScore): CardDrawing => ({
  score,
  sound: () => passageSound(score, keyOf(tonic)),
});

/** A card's drawing: keys lit, a note on a staff or whole bars, and what it plays. */
export interface CardDrawing {
  keyboard?: KeyboardView;
  staff?: { clef: 'treble' | 'bass'; notes: { place: string; sign: PrintedSign }[] };
  score?: MeterScore;
  /** T9: staves with a key signature (one, or one on each clef). */
  keyStaves?: KeyStaff[];
  /** T10: two notes on one staff, in a row or together. */
  pairs?: CardPair[];
  /** Chords, each on a staff of its own. */
  chords?: CardChord[];
  sound?: () => Sound;
}

/**
 * What each card of T7 and T8 (CARTOES-PEDAGOGICOS.md of each) shows: the solved example, drawn like the
 * questions; the cards about sounds also play it. The examples never repeat a question of the round.
 */
export const DRAWN: Readonly<Record<string, CardDrawing>> = {
  'T7.1.N1': { sound: () => twoPairs(pairSound(60, 62), pairSound(60, 69)) },
  'T7.2.N1': { keyboard: keys('E4', [64, 65]), sound: () => twoPairs(pairSound(64, 65), pairSound(65, 67)) },
  'T7.2.N2': { keyboard: keys('B3', [62, 60]) },
  'T7.3.N1': { keyboard: keys('F4', [69, 68]), sound: () => pairSound(69, 68) },
  'T7.3.N2': {
    staff: {
      clef: 'treble',
      notes: [
        { place: 'B4', sign: 'flat' },
        { place: 'B4', sign: 'natural' },
      ],
    },
    sound: () => pairSound(70, 71),
  },
  'T7.4.N1': { keyboard: keys('B3', [63]) },
  'T7.4.N2': { keyboard: keys('E4', [65]) },
  'T7.5.N1': { staff: { clef: 'treble', notes: [{ place: 'A4', sign: 'flat' }] } },
  'T7.5.N2': { staff: { clef: 'bass', notes: [{ place: 'D3', sign: 'flat' }] } },
  'T7.5.N3': { staff: { clef: 'treble', notes: [{ place: 'G4', sign: 'sharp' }] } },
  'T7.6.N1': {
    score: {
      time: timeSignature(2),
      clef: 'treble',
      notes: [at('A4', 'quarter', 'flat'), at('A4', 'quarter'), at('A4', 'quarter'), at('A4', 'quarter')],
      bars: [2],
      end: 'final',
    },
  },
  'T7.6.N2': {
    score: {
      time: timeSignature(4),
      clef: 'bass',
      notes: [at('E3', 'quarter', 'flat'), at('E2', 'quarter'), at('E3', 'quarter', 'natural'), at('E3', 'quarter')],
      bars: [],
      end: 'final',
    },
  },
  'T7.6.N3': {
    score: {
      time: timeSignature(2),
      clef: 'treble',
      notes: [at('G4', 'half', 'sharp', true), at('G4', 'quarter'), at('G4', 'quarter')],
      bars: [1],
      end: 'final',
    },
  },
  'T7.7.N1': { keyboard: keys('E4', [66, 68]), sound: () => pairSound(66, 68) },
  'T7.9.N1': { sound: () => twoPairs(pairSound(64, 65), pairSound(64, 66)) },
  'T7.9.N2': { sound: () => twoPairs(pairSound(62, 63), pairSound(67, 69)) },
  'T7.9.N3': { sound: () => twoPairs(pairSound(69, 67), pairSound(62, 64)) },
  'T7.10.N1': { keyboard: keys('E4', [64]), sound: () => pathSound([64, 65, 67]) },
  'T7.10.N2': { keyboard: keys('B3', [62]), sound: () => pathSound([62, 64, 63, 62]) },
  // T8 · Escala maior: the scales drawn on the keys and heard (piano, a note every 500 ms)
  'T8.1.N1': { keyboard: keys('C4', C_MAJOR), sound: () => twoRuns(C_MAJOR, down(C_MAJOR)) },
  'T8.1.N2': { keyboard: keys('C4', [60, 72]), sound: () => runSound(C_MAJOR) },
  'T8.2.N1': { keyboard: keys('C4', [62, 64, 65]), sound: () => twoPairs(pairSound(62, 64), pairSound(64, 65)) },
  'T8.2.N2': { keyboard: keys('C4', C_MAJOR), sound: () => runSound(C_MAJOR) },
  'T8.2.N3': { keyboard: keys('C4', [60]), sound: () => runSound(C_MAJOR) },
  'T8.3.N1': { keyboard: keys('C4', [67]) },
  'T8.3.N2': { keyboard: keys('G4', G_MAJOR), sound: () => runSound(G_MAJOR) },
  'T8.4.N1': { keyboard: keys('G4', G_MAJOR), sound: () => runSound(G_MAJOR) },
  'T8.4.N2': { keyboard: keys('D4', D_MAJOR), sound: () => runSound(D_MAJOR) },
  'T8.5.N1': { keyboard: keys('F4', F_MAJOR), sound: () => runSound(F_MAJOR) },
  'T8.5.N2': {
    keyboard: { first: pitchedNote('A', 3), whiteKeys: 9, labels: false, lit: BB_MAJOR },
    sound: () => runSound(BB_MAJOR),
  },
  'T8.6.N1': { keyboard: keys('C4', C_MAJOR), sound: () => runSound(down(C_MAJOR)) },
  'T8.6.N2': { keyboard: keys('F4', F_MAJOR), sound: () => runSound(down(F_MAJOR)) },
  'T8.7.N1': { staff: { clef: 'treble', notes: [{ place: 'F5', sign: 'sharp' }] } },
  'T8.7.N2': {
    staff: {
      clef: 'treble',
      notes: [
        { place: 'G4', sign: 'none' },
        { place: 'F5', sign: 'sharp' },
      ],
    },
    sound: () => runSound([67, 78]),
  },
  'T8.7.N3': {
    staff: {
      clef: 'treble',
      notes: [
        { place: 'F4', sign: 'sharp' },
        { place: 'G4', sign: 'flat' },
      ],
    },
  },
  'T8.8.N1': { sound: () => twoRuns(C_MAJOR, [60, 62, 64, 66, 67, 69, 71, 72]) },
  'T8.8.N2': { sound: () => twoRuns([60, 62, 64, 65], [60, 62, 63, 65]) },
  'T8.8.N3': { sound: () => runSound(D_MAJOR) },
  'T8.9.N1': { sound: () => runSound([69, 67, 70, 65]) },
  'T8.9.N2': { sound: () => runSound([60, 62, 64, 67]) },
  'T8.10.N1': { keyboard: keys('D4', D_MAJOR), sound: () => runSound(D_MAJOR) },
  // T9 · Armaduras de clave: the notes sound as the key signature and the bar make them (piano, 400 ms each)
  'T9.1.N1': withSound({ keyStaves: [keyStaff('G', 'treble', ['F4', 'F5', 'F4n'])] }),
  'T9.1.N2': scoreDrawing(
    'G',
    keyScore(
      'G',
      'treble',
      2,
      [at('F4', 'quarter'), at('F5', 'quarter'), at('F4', 'quarter'), at('G4', 'quarter')],
      [2],
    ),
  ),
  'T9.2.N1': withSound({ keyStaves: [keyStaff('G', 'bass', ['F3'])] }),
  'T9.2.N2': { keyStaves: [keyStaff('D', 'treble')] },
  'T9.3.N1': withSound({ keyStaves: [keyStaff('F', 'bass', ['B2'])] }),
  'T9.3.N2': { keyStaves: [keyStaff('Bb', 'bass')] },
  'T9.4.N1': { keyboard: keys('D4', D_MAJOR), keyStaves: [keyStaff('D', 'treble')], sound: () => runSound(D_MAJOR) },
  'T9.4.N2': { keyStaves: [keyStaff('Bb', 'treble'), keyStaff('F', 'treble')] },
  'T9.4.N3': { keyboard: keys('F4', F_MAJOR), sound: () => runSound(F_MAJOR) },
  'T9.5.N1': { keyStaves: [keyStaff('D', 'treble'), keyStaff('C', 'treble')] },
  'T9.5.N2': { keyStaves: [keyStaff('G', 'treble'), keyStaff('G', 'bass')] },
  'T9.6.N1': withSound({ keyStaves: [keyStaff('D', 'treble', ['C5']), keyStaff('G', 'treble', ['E4'])] }),
  'T9.6.N2': withSound({ keyStaves: [keyStaff('G', 'treble', ['D4', 'E4', 'F4'])] }),
  'T9.6.N3': withSound({ keyStaves: [keyStaff('F', 'treble', ['B4'])] }),
  'T9.7.N1': withSound({ keyStaves: [keyStaff('G', 'treble', ['F4b'])] }),
  'T9.7.N2': scoreDrawing(
    'G',
    keyScore(
      'G',
      'treble',
      4,
      [at('F4', 'quarter', 'natural'), at('F4', 'quarter'), at('F4', 'quarter', 'sharp'), at('G4', 'quarter')],
      [],
    ),
  ),
  'T9.7.N3': scoreDrawing(
    'G',
    keyScore(
      'G',
      'treble',
      2,
      [at('F4', 'quarter', 'natural'), at('F5', 'quarter'), at('F4', 'quarter'), at('G4', 'quarter')],
      [2],
    ),
  ),
  'T9.7.N4': scoreDrawing(
    'G',
    keyScore(
      'G',
      'treble',
      2,
      [at('G4', 'quarter'), at('F4', 'quarter', 'natural', true), at('F4', 'quarter'), at('F4', 'quarter')],
      [2],
    ),
  ),
  'T9.8.N1': { sound: () => twoRuns([62, 64, 65, 67], [62, 64, 66, 67]) },
  // the notes drawn without a key signature; the sound is the one of the answer, Sol maior (AC60)
  'T9.8.N2': {
    keyStaves: [keyStaff('C', 'treble', ['D4', 'E4', 'F4', 'G4'])],
    sound: () => staffAttacks(keyStaff('G', 'treble', ['D4', 'E4', 'F4', 'G4'])),
  },
  'T9.8.N3': withSound({ keyStaves: [keyStaff('F', 'treble', ['A4', 'B4', 'C5', 'D5'])] }),
  'T9.9.N1': scoreDrawing('Bb', keyScore('Bb', 'bass', 2, [at('B3', 'quarter', 'natural'), at('B2', 'quarter')], [])),
  // T10 · Intervalos: two notes on a staff, on the keys or only heard; the bar of T10.10
  ...T10_DRAWN,
  'T10.10.N2': scoreDrawing(
    'G',
    keyScore(
      'G',
      'treble',
      2,
      [at('F4', 'quarter'), at('G4', 'quarter'), at('F4', 'quarter', 'natural'), at('G4', 'quarter')],
      [2],
    ),
  ),
  // T12 · Tríades e cifras: chords on a staff, on the keys, in bars or only heard
  ...T12_DRAWN,
  'T12.2.N2': {
    staff: {
      clef: 'treble',
      notes: [
        { place: 'B4', sign: 'flat' },
        { place: 'F4', sign: 'sharp' },
      ],
    },
    sound: () => pathSound([70, 66]),
  },
  // T11 · Escalas menores: runs on the keys or heard; on a staff, under the key signature of the relative major
  ...T11_DRAWN,
  'T11.4.N1': { keyStaves: [keyStaff('F', 'treble'), keyStaff('F', 'bass')] },
  'T11.4.N2': { keyStaves: [keyStaff('G', 'treble'), keyStaff('G', 'bass')] },
  'T11.7.N1': withSound({ keyStaves: [keyStaff('Bb', 'treble', ['D4', 'E4n', 'F4s', 'G4'])] }),
  'T11.7.N2': scoreDrawing(
    'Bb',
    keyScore(
      'Bb',
      'treble',
      2,
      [at('E4', 'quarter', 'natural'), at('E4', 'quarter'), at('E4', 'quarter'), at('D4', 'quarter')],
      [2],
    ),
  ),
};

/** The objectives of a part, one per level. */
const objectivesOf = (substage: string) =>
  Array.from({ length: levelsOf(substage) }, (_, i) => levelSpec(substage, i + 1)?.objective ?? '');

/**
 * T7 to T12 · the cards of a part: one per level, each with a short text, a solved example, its drawing
 * and, for the cards about sounds, the example to hear. Nothing to answer, nothing scored.
 */
export function PitchCardExample({ substage }: { substage: string }) {
  return (
    <div className="flex flex-col gap-4">
      {objectivesOf(substage).map((objective) => (
        <ObjectiveCard key={objective} objective={objective} />
      ))}
    </div>
  );
}

function ObjectiveCard({ objective }: { objective: string }) {
  const { t } = useTranslation();
  // "T7.5.N3" is a key with dots: the texts are under "T7_5_N3"
  const text = (part: 'title' | 'text' | 'example') =>
    (t as unknown as (key: string) => string)(`pitch.cards.${objective.replaceAll('.', '_')}.${part}`);
  const askToListen = useListen();
  const drawn = DRAWN[objective];
  const play = async () => {
    if (!drawn?.sound) return;
    await stopSounds().catch(() => undefined);
    await playSound(drawn.sound()).catch(() => undefined);
  };
  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-borda p-4" aria-label={text('title')}>
      <h2 className="text-xl leading-7 font-extrabold">{text('title')}</h2>
      <p className="text-lg leading-7">{text('text')}</p>
      {drawn?.keyboard && (
        <PianoKeyboard
          view={drawn.keyboard}
          fit
          label={visualLabel(t, { type: 'keys', keyboard: drawn.keyboard })}
          noteName={(n) => noteName(n.note)}
        />
      )}
      {drawn?.staff && (
        <div className="flex justify-center gap-2">
          {drawn.staff.notes.map((n, i) => (
            <Staff
              key={i}
              clef={drawn.staff!.clef}
              label={visualLabel(t, {
                type: 'staff',
                clef: drawn.staff!.clef,
                notes: [{ letter: n.place[0] as Letter, octave: Number(n.place[1]), sign: n.sign }],
              })}
              notes={[{ note: pitchedNote(n.place[0] as Letter, Number(n.place[1])), sign: n.sign }]}
            />
          ))}
        </div>
      )}
      {drawn?.pairs && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] justify-items-center gap-2">
          {drawn.pairs.map(({ clef, notes, together }, i) => {
            const [from, to] = notes.map(parsePitchedNote) as [PitchedNote, PitchedNote];
            return (
              <Staff
                key={i}
                clef={clef}
                together={together}
                label={intervalVisualLabel(t, {
                  type: 'staff',
                  clef,
                  pair: [from, to],
                  ...(together ? { together: true as const } : {}),
                })}
                notes={[{ note: from }, { note: to }]}
              />
            );
          })}
        </div>
      )}
      {drawn?.chords && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] justify-items-center gap-2">
          {drawn.chords.map((chord, i) => (
            <Staff
              key={i}
              together
              clef={chord.clef}
              label={chordVisualLabel(t, { type: 'staff', ...chord })}
              notes={chord.notes.map((note) => ({ note }))}
            />
          ))}
        </div>
      )}
      {drawn?.keyStaves?.map((staff, i) => (
        <Staff
          key={i}
          clef={staff.clef}
          keySigns={staff.signs}
          label={keyStaffLabel(t, staff)}
          notes={staff.notes.map((n) => ({ note: pitchedNote(n.letter, n.octave), sign: n.sign }))}
        />
      ))}
      {drawn?.score && <MeterScoreView score={drawn.score} label={scoreLabel(t, drawn.score)} />}
      <p className="text-lg leading-7">
        <strong>{t('pitch.cards.exampleLabel')}:</strong> {text('example')}
      </p>
      {drawn?.sound && (
        <Button variant="secondary" fullWidth onClick={() => askToListen(() => void play())}>
          <span className="flex items-center justify-center gap-2">
            <Icon name="speaker" size={24} />
            {t('pitch.cards.listen')}
          </span>
        </Button>
      )}
    </section>
  );
}
