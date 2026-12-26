import {
  T7_BETWEEN_PAIRS_SECONDS,
  type KeyboardView,
  type MeterScore,
  type Sound,
  levelSpec,
  levelsOf,
  pairSound,
  pathSound,
} from '@clube/games';
import { type Letter, type MeterNote, type PrintedSign, pitchedNote, timeSignature } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { noteName } from '../../game-text/note-name';
import { visualLabel } from '../../game-text/pitch-text';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';
import { MeterScoreView, PianoKeyboard, Staff } from '../molecules';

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

/** Two pairs one after the other, with the silence the sheet proposes between them (450 ms). */
const twoPairs = (a: Sound, b: Sound): Sound => {
  const shift = Math.max(...a.events.map((e) => e.at + e.duration)) + T7_BETWEEN_PAIRS_SECONDS;
  return { events: [...a.events, ...b.events.map((e) => ({ ...e, at: e.at + shift }))] };
};

/** A card's drawing: keys lit, a note on a staff or whole bars, and what it plays. */
interface CardDrawing {
  keyboard?: KeyboardView;
  staff?: { clef: 'treble' | 'bass'; notes: { place: string; sign: PrintedSign }[] };
  score?: MeterScore;
  sound?: () => Sound;
}

/**
 * What each card of T7 (CARTOES-PEDAGOGICOS.md) shows: the solved example, drawn like the
 * questions; the cards about sounds also play it. The examples never repeat a question of the round.
 */
const DRAWN: Readonly<Record<string, CardDrawing>> = {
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
};

/** The objectives of a part, one per level. */
const objectivesOf = (substage: string) =>
  Array.from({ length: levelsOf(substage) }, (_, i) => levelSpec(substage, i + 1)?.objective ?? '');

/**
 * T7 · the cards of a part: one per level, each with a short text, a solved example, its drawing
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
      {drawn?.score && (
        <MeterScoreView score={drawn.score} label={visualLabel(t, { type: 'measure', score: drawn.score })} />
      )}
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
