import { midiOf } from '@clube/theory';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey, preloadPiano } from '../audio/piano';
import { stopSounds } from '../audio/sounds';
import { useSoundLifecycle } from '../audio/useSoundLifecycle';
import { OptionButton } from '../components/atoms';
import { type KeyInfo, type KeyMark, PianoKeyboard, SegmentedControl, Staff } from '../components/molecules';
import { intervalHint, labIntervalName, labNoteName, shortIntervalName, spokenNoteName } from '../game-text/lab-text';
import { useMediaQuery } from '../hooks';
import { LabFrame } from './LabFrame';
import { NoteList } from './NoteList';
import { NotePicker } from './NotePicker';
import {
  CLEAN_INTERVALS,
  INTERVAL_LISTS,
  type IntervalList,
  type IntervalsState,
  arrivalFrom,
  canStartFrom,
  chooseFromLetter,
  hintOf,
  isCleanIntervals,
  ledgerLinesAbove,
  needsHighPiano,
  notesOf,
  sameInterval,
} from './intervals-state';
import { keyNameOf } from './key-name';
import { keysFor } from './key-view';
import type { LabTabProps } from './lab-tab';
import { oneByOneSound, togetherSound } from './sounds';
import { useLabPlayer } from './useLabPlayer';
import { writtenInOneBar } from './written-notes';

/** White keys all in view on a phone: every interval up to the octave. */
const MOST_IN_VIEW = 9;
/** On a computer the keys may be narrower: they are for a mouse. */
const NARROW_KEY = 30;
const LISTS = Object.keys(INTERVAL_LISTS) as IntervalList[];
const DEPARTURE = 0;
const ARRIVAL = 1;

/** Intervalos: from any note, what each interval arrives at, on the staff, on the keys and by ear. */
export function IntervalsTab({ state, onState, names, onNames }: LabTabProps<IntervalsState>) {
  const { t } = useTranslation();
  const { sounding, listen, stopListening } = useLabPlayer<number>();
  const wideScreen = useMediaQuery('(min-width: 1024px)');
  useSoundLifecycle('lab-intervals');
  useEffect(preloadPiano, []);

  const { from, interval, list } = state;
  const notes = useMemo(() => notesOf({ from, interval, list }), [from, interval, list]);
  const midis = notes.map(midiOf);
  const { first, whiteKeys } = useMemo(() => keysFor(notes), [notes]);
  const numbers = ['1', String(interval.number)];
  const sound = { highPiano: needsHighPiano(midis) };

  const change = (next: IntervalsState) => {
    stopSounds();
    onState(next);
  };
  const tap = (midi: number) => {
    stopListening();
    void playKey(midi, { highPiano: needsHighPiano([midi]) });
  };

  /** The places of the two notes on this key: both, for a uníssono or a 2ª diminuta. */
  const placesOn = (midi: number) => [DEPARTURE, ARRIVAL].filter((i) => midis[i] === midi);
  const keyInfo = Object.fromEntries(
    midis.map((midi): [number, KeyInfo] => {
      const places = placesOn(midi);
      return [
        midi,
        { kind: 'degrees', degrees: places.map((i) => numbers[i]!), name: labNoteName(notes[places[0]!]!.note) },
      ];
    }),
  );
  const marks = Object.fromEntries(midis.map((midi): [number, KeyMark] => [midi, 'inside']));
  const [departure, arrival] = notes;
  const spoken = (i: number) => spokenNoteName(t, notes[i]!.note);
  return (
    <LabFrame
      title={labIntervalName(t, interval)}
      symbol={shortIntervalName(t, interval)}
      status={t('lab.intervals.distance', {
        from: labNoteName(departure.note),
        to: labNoteName(arrival.note),
        count: interval.semitones,
      })}
      result={
        <div className="flex w-full items-center gap-3">
          <div className="w-[42%] max-w-[240px] shrink-0">
            <Staff
              bare
              narrow
              room={{ above: ledgerLinesAbove(state), below: 1, textLines: 0 }}
              label={t('lab.keyboard.staff', { notes: [spoken(DEPARTURE), spoken(ARRIVAL)].join(', ') })}
              notes={writtenInOneBar(notes).map((written, i) => ({
                ...written,
                tone: sounding.includes(i) ? 'lit' : 'plain',
              }))}
            />
          </div>
          <NoteList
            notes={[ARRIVAL, DEPARTURE].map((i) => ({
              number: numbers[i]!,
              name: labNoteName(notes[i]!.note),
              spoken: spoken(i),
              role: t(i === ARRIVAL ? 'lab.intervals.arrival' : 'lab.intervals.departure'),
              sounding: sounding.includes(i),
            }))}
          />
        </div>
      }
      keyboard={
        <PianoKeyboard
          view={{ first, whiteKeys, labels: names, lit: [] }}
          fit={whiteKeys <= MOST_IN_VIEW}
          follow
          {...(wideScreen ? { narrowestKey: NARROW_KEY } : {})}
          short
          lowOnWide
          marks={marks}
          keyInfo={keyInfo}
          sounding={sounding.map((i) => midis[i]!)}
          onTap={tap}
          noteName={(p) => labNoteName(p.note)}
          keyName={(midi) => {
            const places = placesOn(midi);
            if (places.length === 0) return keyNameOf(t, midi);
            return t('lab.intervals.key', {
              note: places
                .map(spoken)
                .filter((name, i, all) => all.indexOf(name) === i)
                .join(` ${t('lab.and')} `),
              role: places
                .map((i) => t(i === ARRIVAL ? 'lab.intervals.arrival' : 'lab.intervals.departure'))
                .join(` ${t('lab.and')} `),
            });
          }}
        />
      }
      listen={[
        {
          label: t('lab.together'),
          // two notes on the same key are one sound
          onClick: () => void listen(togetherSound([...new Set(midis)]), () => [DEPARTURE, ARRIVAL], sound),
        },
        { label: t('lab.oneByOne'), onClick: () => void listen(oneByOneSound(midis), (i) => [i], sound) },
      ]}
      canClear={!isCleanIntervals(state)}
      onClear={() => change(CLEAN_INTERVALS)}
      options={[
        {
          label: t('lab.intervals.from'),
          content: (
            <NotePicker
              label={t('lab.intervals.from')}
              value={from}
              onLetter={(letter) => change(chooseFromLetter(state, letter))}
              onNote={(note) => change({ ...state, from: note })}
              look={(note) => (canStartFrom(note, interval) ? 'plain' : 'off')}
            />
          ),
        },
        {
          label: t('lab.intervals.interval'),
          content: (
            <>
              <SegmentedControl<IntervalList>
                label={t('lab.intervals.interval')}
                value={list}
                fitText
                onChange={(next) => change({ ...state, list: next })}
                options={LISTS.map((value) => ({ value, label: t(`lab.intervals.list.${value}`) }))}
              />
              <div role="group" aria-label={t(`lab.intervals.listName.${list}`)} className="grid grid-cols-5 gap-1.5">
                {INTERVAL_LISTS[list].map((option) => {
                  const to = arrivalFrom(from, option);
                  const name = labIntervalName(t, option);
                  return (
                    <OptionButton
                      key={`${option.number}-${option.quality}`}
                      selected={sameInterval(option, interval)}
                      disabled={!to}
                      detail={to ? labNoteName(to.note) : '–'}
                      label={
                        to
                          ? t('lab.intervals.option', { name, note: spokenNoteName(t, to.note) })
                          : t('lab.intervals.unavailable', { name })
                      }
                      onClick={() => change({ ...state, interval: option })}
                    >
                      {shortIntervalName(t, option)}
                    </OptionButton>
                  );
                })}
              </div>
            </>
          ),
        },
      ]}
      names={names}
      onNames={onNames}
      hint={intervalHint(t, hintOf(interval), interval.number, departure.note, arrival.note)}
    />
  );
}
