import { type Instrument, type Sound, type TextAnswer } from '@clube/games';
import { diatonicShift, midiOf, parsePitchedNote } from '@clube/theory';
import { letterName } from '../../game-text/keyboard-text';
import { type ComponentType, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound } from '../../audio/sounds';
import { useSoundLifecycle } from '../../audio/useSoundLifecycle';
import { useListen } from '../../settings/sound-notice';
import { Icon } from '../atoms';
import { PianoKeyboard } from '../molecules';
import { ClefCardExample } from './ClefCardExample';
import { MeterCardExample } from './MeterCardExample';
import { PitchCardExample } from './PitchCardExample';
import { RhythmCardExample } from './RhythmCardExample';
import { StaffCardExample } from './StaffCardExample';

const note = (pitch: string): Sound => ({ events: [{ at: 0, duration: 1.5, gain: 0.8, pitch, instrument: 'piano' }] });

/** A button of a card: what it says (an answer's words or, T1 v2.0, an instrument's name) and its sound. */
type CardSound = { answer: TextAnswer | Instrument; sound: Sound };
/** Sounds to hear on a card: T1.2 a low and a high note (Sol3 and Dó6, the ends of the range). */
const CARD_SOUNDS: Readonly<Record<string, readonly CardSound[]>> = {
  'T1.2': [
    { answer: 'low', sound: note('G3') },
    { answer: 'high', sound: note('C6') },
  ],
};
/** The sustained sound of T1 v2.0 at Dó5, with its level in dB (and where it goes, for a ramp). */
const steady = (duration: number, levelDb = 0, endLevelDb?: number): Sound => ({
  events: [
    {
      at: 0,
      duration,
      gain: 10 ** (levelDb / 20),
      pitch: 'C5',
      synth: 'triangle',
      levelDb,
      ...(endLevelDb === undefined ? {} : { endLevelDb }),
    },
  ],
});
/** T1.7 card: the sustained Dó5 of 1 s, then the same with one thing changed. */
function changed(change: { pitch?: string; duration?: number; levelDb?: number; instrument?: Instrument }): Sound {
  const first = steady(1).events[0]!;
  const levelDb = change.levelDb ?? 0;
  const { synth, ...plain } = first;
  const second = {
    ...(change.instrument ? { ...plain, instrument: change.instrument } : { ...plain, synth: synth! }),
    at: 1.4,
    gain: 10 ** (levelDb / 20),
    levelDb,
    ...(change.pitch ? { pitch: change.pitch } : {}),
    ...(change.duration ? { duration: change.duration } : {}),
  };
  return { events: [first, second] };
}

/**
 * T1 v2.0: T1.1, a sound with a clear pitch (a flute) and one without (a noise the app makes), the
 * same length and level. Never one of the sounds of the questions' bank as it is asked there.
 */
const CARD_SOUNDS_V2: Readonly<Record<string, readonly CardSound[]>> = {
  'T1.1': [
    { answer: 'withPitch', sound: { events: [{ at: 0, duration: 1.5, gain: 1, pitch: 'A4', instrument: 'flute' }] } },
    {
      answer: 'withoutPitch',
      sound: { events: [{ at: 0, duration: 1.5, gain: 1, synth: 'pinkNoise', levelDb: 0 }] },
    },
  ],
  // T1.4: the sustained sound of the questions, short and long (lengths no question uses)
  'T1.4': [
    { answer: 'lastsLess', sound: steady(0.45) },
    { answer: 'lastsMore', sound: steady(2.2) },
  ],
  // T1.5: louder and softer (12 dB apart), then a sound that grows and one that fades
  'T1.5': [
    { answer: 'louder', sound: steady(1.2) },
    { answer: 'softer', sound: steady(1.2, -12) },
    { answer: 'gotLouder', sound: steady(2, -12, 0) },
    { answer: 'gotSofter', sound: steady(2, 0, -12) },
  ],
  // T1.6: the same note (Sol4) on the four sources, a length no question uses
  'T1.6': (['piano', 'flute', 'guitar', 'violin'] as const).map((instrument) => ({
    answer: instrument,
    sound: { events: [{ at: 0, duration: 1.2, gain: 1, pitch: 'G4', instrument, levelDb: 0 }] },
  })),
  // T1.7: one change at a time, from the same first sound (the sustained Dó5 of 1 s)
  'T1.7': [
    { answer: 'propPitch', sound: changed({ pitch: 'G5' }) },
    { answer: 'propDuration', sound: changed({ duration: 2.2 }) },
    { answer: 'propIntensity', sound: changed({ levelDb: -12 }) },
    { answer: 'propTimbre', sound: changed({ instrument: 'flute' }) },
  ],
};

const INSTRUMENT_NAMES: ReadonlySet<string> = new Set(['piano', 'flute', 'guitar', 'violin']);

/** Buttons that play the sounds of a card. */
function CardSounds({ substage }: { substage: string }) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState<number | undefined>();
  const listen = useListen();
  const own = CARD_SOUNDS_V2[substage];
  const sounds = own ?? CARD_SOUNDS[substage];
  if (!sounds) return null;
  return (
    // the long answers of 2.0 one under the other, each on one line
    <div className={own ? 'flex flex-col gap-3' : 'flex gap-3'}>
      {sounds.map((s, i) => (
        <button
          key={s.answer}
          type="button"
          aria-pressed={playing === i}
          onClick={() =>
            listen(() => {
              setPlaying(i);
              void playSound(s.sound)
                .catch(() => undefined)
                .then((ended) => {
                  // cut by another button: that one is lit now
                  if (ended !== false) setPlaying(undefined);
                });
            })
          }
          className={[
            'flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-2 py-2 text-lg leading-6 font-extrabold',
            playing === i ? 'bg-primaria text-texto-sobre-primaria' : 'border-2 border-primaria bg-fundo text-primaria',
          ].join(' ')}
        >
          <Icon name="speaker" size={24} />
          {INSTRUMENT_NAMES.has(s.answer)
            ? t(`listen.instruments.${s.answer as Instrument}`)
            : t(`listen.answers.${s.answer as TextAnswer}`)}
        </button>
      ))}
    </div>
  );
}

/**
 * T2 v2.0, the names on a keyboard that does not start on the Dó. T2.3 (Fá to Fá): the names are
 * read from the groups of black keys, not from the place on the screen; only on the card, the
 * questions have no names on the keys. T2.5 (Mi to Mi): after the Si comes the Dó, and the last Mi
 * is higher than the first: the same name, not the same sound.
 */
function KeyboardNamesExample({
  from,
  label,
  octave = false,
}: {
  from: string;
  label: 'keyboardNames' | 'keyboardOrder' | 'keyboardOctave';
  /** T2.6: the two Dós lit, and the 8 white keys from one to the other numbered. */
  octave?: boolean;
}) {
  const { t } = useTranslation();
  const first = parsePitchedNote(from);
  const whites = Array.from({ length: 8 }, (_, i) => midiOf(diatonicShift(first, i)));
  return (
    <PianoKeyboard
      view={{ first, whiteKeys: 8, labels: true, lit: octave ? [whites[0]!, whites[7]!] : [] }}
      numbers={octave ? whites : undefined}
      noteName={(n) => letterName(n.note.letter)}
      label={t(`trail.cardExample.${label}`)}
      fit
    />
  );
}

/** The cards of each stage, by the drawing they need: a new stage picks the one of its subject. */
const STAGE_EXAMPLES: Readonly<Record<string, ComponentType<{ substage: string }>>> = {
  T3: StaffCardExample,
  T4: ClefCardExample,
  T5: RhythmCardExample,
  T6: MeterCardExample,
  T7: PitchCardExample,
  T8: PitchCardExample,
  T9: PitchCardExample,
  T10: PitchCardExample,
  T11: PitchCardExample,
  T12: PitchCardExample,
};

/** What there is to see or hear on the example card of a part: the same for the student and the teacher. */
export function PartCardExample({ substage }: { substage: string }) {
  useSoundLifecycle(substage);
  if (substage === 'T2.3') return <KeyboardNamesExample from="F3" label="keyboardNames" />;
  if (substage === 'T2.5') return <KeyboardNamesExample from="E3" label="keyboardOrder" />;
  if (substage === 'T2.6') return <KeyboardNamesExample from="C4" label="keyboardOctave" octave />;
  const Example = STAGE_EXAMPLES[substage.split('.')[0]!] ?? CardSounds;
  return <Example substage={substage} />;
}
