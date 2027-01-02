import { parsePitchedNote } from '@clube/theory';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey, preloadPiano } from '../audio/piano';
import { stopSounds } from '../audio/sounds';
import { useSoundLifecycle } from '../audio/useSoundLifecycle';
import { OptionButton } from '../components/atoms';
import { type KeyInfo, PianoKeyboard, SegmentedControl, Staff } from '../components/molecules';
import { noteName } from '../game-text/note-name';
import { LabFrame } from './LabFrame';
import {
  CLEAN,
  type KeyboardState,
  MAX_KEYS,
  STARTS,
  type Start,
  isClean,
  noteOfKey,
  startFrom,
  startOf,
  toggleKey,
  writtenNotes,
} from './keyboard-state';
import type { LabTabProps } from './lab-tab';
import { oneByOneSound, togetherSound } from './sounds';
import { useLabPlayer } from './useLabPlayer';

/** Dó4 to Dó5: eight white keys, all in view on a phone. */
const FIRST = parsePitchedNote('C4');
const WHITE_KEYS = 8;
const HIGH_C = 72;
/** These keys go one ledger line under the staff (Dó4) and none over it; the names take one line. */
const ROOM = { above: 0, below: 1, textLines: 1 } as const;
const START_KEYS = Object.keys(STARTS) as Start[];

/** Teclado: mark up to six keys, see them on the staff and listen. No combination is wrong. */
export function KeyboardTab({ state, onState, names, onNames }: LabTabProps<KeyboardState>) {
  const { t } = useTranslation();
  const { sounding, listen, stopListening } = useLabPlayer<number>();
  useSoundLifecycle('lab-keyboard');
  useEffect(preloadPiano, []);

  const notes = writtenNotes(state);
  const nameOf = (midi: number) => noteName(noteOfKey(midi, state.blackKeys).note);

  const { keys } = state;
  /** Another set of notes: what was sounding is no longer on the screen. */
  const change = (next: KeyboardState) => {
    stopSounds();
    onState(next);
  };
  const tap = (midi: number) => {
    stopListening();
    void playKey(midi);
    onState(toggleKey(state, midi));
  };

  const dots = Object.fromEntries(state.keys.map((midi): [number, KeyInfo] => [midi, { kind: 'dot' }]));
  const chosen = Object.fromEntries(state.keys.map((midi) => [midi, 'chosen' as const]));
  return (
    <LabFrame
      title={t('lab.keyboard.title')}
      status={
        state.keys.length > 0
          ? t('lab.keyboard.marked', { count: state.keys.length, max: MAX_KEYS })
          : t('lab.keyboard.noneMarked')
      }
      result={
        <Staff
          bare
          row
          room={ROOM}
          label={
            notes.length > 0
              ? t('lab.keyboard.staff', { notes: notes.map(({ note }) => noteName(note.note)).join(', ') })
              : t('lab.keyboard.emptyStaff')
          }
          notes={notes.map(({ note, sign }, i) => ({
            note,
            sign,
            label: noteName(note.note),
            tone: sounding.includes(state.keys[i]!) ? 'lit' : 'plain',
          }))}
        />
      }
      keyboard={
        <PianoKeyboard
          view={{ first: FIRST, whiteKeys: WHITE_KEYS, labels: names, lit: [] }}
          fit
          short
          lowOnWide
          marks={chosen}
          keyInfo={dots}
          sounding={sounding}
          onTap={tap}
          noteName={(p) => noteName(p.note)}
          keyName={(midi) => t(midi === HIGH_C ? 'lab.highKey' : 'lab.key', { note: nameOf(midi) })}
        />
      }
      canListen={state.keys.length > 0}
      listen={[
        { label: t('lab.together'), onClick: () => void listen(togetherSound(keys), () => keys) },
        { label: t('lab.oneByOne'), onClick: () => void listen(oneByOneSound(keys), (i) => [keys[i]!]) },
      ]}
      canClear={!isClean(state)}
      onClear={() => change(CLEAN)}
      options={[
        {
          label: t('lab.keyboard.blackKeys'),
          content: (
            <SegmentedControl
              label={t('lab.keyboard.blackKeys')}
              value={state.blackKeys}
              onChange={(blackKeys) => onState({ ...state, blackKeys })}
              options={[
                { value: 'sharp', label: t('lab.keyboard.sharp') },
                { value: 'flat', label: t('lab.keyboard.flat') },
              ]}
            />
          ),
        },
        {
          label: t('lab.keyboard.starts'),
          content: (
            <div role="group" aria-label={t('lab.keyboard.starts')} className="grid grid-cols-3 gap-2">
              {START_KEYS.map((start) => (
                <OptionButton
                  key={start}
                  selected={startOf(state) === start}
                  onClick={() => change(startFrom(state, start))}
                >
                  {t(`lab.keyboard.start.${start}`)}
                </OptionButton>
              ))}
            </div>
          ),
        },
      ]}
      names={names}
      onNames={onNames}
      hint={t('lab.keyboard.hint')}
    />
  );
}
