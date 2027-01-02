import { type PitchedNote, type ScaleType, midiOf } from '@clube/theory';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey, preloadPiano } from '../audio/piano';
import { stopSounds } from '../audio/sounds';
import { useSoundLifecycle } from '../audio/useSoundLifecycle';
import { OptionButton } from '../components/atoms';
import { type KeyInfo, type KeyMark, PianoKeyboard, SegmentedControl, Staff } from '../components/molecules';
import {
  comparedMajor,
  labNoteName,
  labScaleName,
  lessUsualText,
  scaleHint,
  spokenNoteName,
} from '../game-text/lab-text';
import { LabFrame } from './LabFrame';
import { LabNotice } from './LabNotice';
import { NotePicker } from './NotePicker';
import { degreeText } from './degree-text';
import { keyNameOf } from './key-name';
import { keysFor } from './key-view';
import type { LabTabProps } from './lab-tab';
import {
  CLEAN_SCALES,
  SCALE_FAMILIES,
  type Scale,
  type ScaleFamily,
  type ScalesState,
  askScale,
  backToMode,
  chooseTonicLetter,
  compareWithMajor,
  isCleanScales,
  isUsualScale,
  openFamily,
  ownDegrees,
  seeEquivalent,
  shownNotes,
  stepsBetween,
} from './scales-state';
import { oneByOneSound } from './sounds';
import { useLabPlayer } from './useLabPlayer';

/** One ledger line over the staff (Si5) and one under it (Dó4); degrees, names, and the steps between the notes. */
const ROOM = { above: 1, below: 1, textLines: 2, between: true } as const;

/** Escalas: any scale on any tonic, on the staff and on the keys, up and down. */
export function ScalesTab({ state, onState, names, onNames }: LabTabProps<ScalesState>) {
  const { t } = useTranslation();
  const [goingDown, setGoingDown] = useState(false);
  const { sounding, listen, stopListening } = useLabPlayer<number>();
  useSoundLifecycle('lab-scales');
  useEffect(preloadPiano, []);

  const { aside, type } = state;
  const notes = shownNotes(state, goingDown);
  const midis = notes.map(midiOf);
  const own = ownDegrees(state);
  // the keyboard starts at the tonic, the same way up and down
  const { tonic } = state;
  const { first, whiteKeys } = useMemo(() => keysFor(shownNotes({ tonic, type }, false)), [tonic, type]);

  /** Another scale, or another answer on the screen: what was sounding is no longer there. */
  const change = (next: ScalesState) => {
    stopSounds();
    setGoingDown(false);
    onState(next);
  };
  const play = async (down: boolean) => {
    setGoingDown(down);
    const run = shownNotes(state, down).map(midiOf);
    const order = down ? [...run].reverse() : run;
    const last = order.length - 1;
    const mine = await listen(oneByOneSound(order), (i) => [down ? last - i : i]);
    if (mine) setGoingDown(false);
  };
  const tap = (midi: number) => {
    stopListening();
    void playKey(midi);
  };

  const lessUsualName = (scale: Scale) =>
    t('lab.scales.lessUsualName', { scale: labScaleName(t, scale, (n) => spokenNoteName(t, n)) });
  const notice = (where: 'sign' | 'type') =>
    aside?.kind === 'lessUsual' && aside.where === where ? (
      <LabNotice
        text={lessUsualText(t, aside)}
        action={t('lab.scales.see', {
          scale: labScaleName(t, { tonic: aside.equivalent, type: aside.scale.type }),
        })}
        onAction={() => change(seeEquivalent(aside))}
      />
    ) : null;
  const major = comparedMajor(state);
  const hintAction =
    aside?.kind === 'comparing'
      ? {
          label: t('lab.scales.backTo', { scale: labScaleName(t, aside.mode) }),
          onClick: () => change(backToMode(aside)),
        }
      : major && {
          label: t('lab.scales.compareWith', { scale: labScaleName(t, major) }),
          onClick: () => change(compareWithMajor(state)),
        };

  const keyInfo = Object.fromEntries(
    notes.map((note, i): [number, KeyInfo] => [
      midis[i]!,
      {
        kind: 'degrees',
        degrees: [degreeText(i + 1, 'key')],
        name: labNoteName(note.note),
        outlined: own.includes(i + 1),
      },
    ]),
  );
  const marks = Object.fromEntries(midis.map((midi): [number, KeyMark] => [midi, 'inside']));
  const spoken = (note: PitchedNote) => spokenNoteName(t, note.note);
  return (
    <LabFrame
      title={labScaleName(t, state)}
      status={t('lab.scales.steps')}
      result={
        // almost from side to side of the card on a phone: eight names of 16px need it
        <div className="-mx-3 flex flex-1 justify-center sm:mx-0 lg:max-w-[460px]">
          <Staff
            bare
            row
            room={ROOM}
            label={t('lab.keyboard.staff', { notes: notes.map(spoken).join(', ') })}
            notes={notes.map((note, i) => ({
              note,
              label: labNoteName(note.note),
              upperLabel: degreeText(i + 1, 'staff'),
              framed: own.includes(i + 1),
              tone: sounding.includes(i) ? 'lit' : 'plain',
            }))}
            between={stepsBetween(notes).map((step) => ({
              text: t(`lab.scales.step.${step}`),
              low: step === 'toneAndHalf',
            }))}
          />
        </div>
      }
      keyboard={
        <PianoKeyboard
          view={{ first, whiteKeys, labels: names, lit: [] }}
          fit
          short
          lowOnWide
          marks={marks}
          keyInfo={keyInfo}
          sounding={sounding.map((i) => midis[i]!)}
          onTap={tap}
          noteName={(p) => labNoteName(p.note)}
          keyName={(midi) => {
            const place = midis.indexOf(midi);
            if (place < 0) return keyNameOf(t, midi);
            return t(own.includes(place + 1) ? 'lab.scales.ownKey' : 'lab.scales.key', {
              note: spoken(notes[place]!),
              degree: degreeText(place + 1, 'key'),
            });
          }}
        />
      }
      listen={[
        { label: t('lab.scales.up'), onClick: () => void play(false) },
        { label: t('lab.scales.down'), onClick: () => void play(true) },
      ]}
      canClear={!isCleanScales(state)}
      onClear={() => change(CLEAN_SCALES)}
      options={[
        {
          label: t('lab.scales.tonic'),
          content: (
            <>
              <NotePicker
                label={t('lab.scales.tonic')}
                value={tonic}
                onLetter={(letter) => change(chooseTonicLetter(state, letter))}
                onNote={(note) => change(askScale(state, { tonic: note, type }, 'sign'))}
                look={(note) => {
                  const scale = { tonic: note, type };
                  return isUsualScale(scale) ? 'plain' : { muted: lessUsualName(scale) };
                }}
              />
              {notice('sign')}
            </>
          ),
        },
        {
          label: t('lab.scales.kind'),
          content: (
            <>
              <SegmentedControl<ScaleFamily>
                label={t('lab.scales.kind')}
                value={state.family}
                onChange={(family) => change(openFamily(state, family))}
                options={[
                  { value: 'basic', label: t('lab.scales.family.basic') },
                  { value: 'modes', label: t('lab.scales.family.modes') },
                ]}
              />
              <div
                role="group"
                aria-label={t(`lab.scales.family.${state.family}`)}
                className={`grid gap-1.5 ${state.family === 'modes' ? 'grid-cols-3 lg:grid-cols-4' : 'grid-cols-2'}`}
              >
                {SCALE_FAMILIES[state.family].map((option: ScaleType) => {
                  const scale = { tonic, type: option };
                  return (
                    <OptionButton
                      key={option}
                      selected={option === type}
                      {...(isUsualScale(scale) ? {} : { muted: true, label: lessUsualName(scale) })}
                      onClick={() => change(askScale(state, scale, 'type'))}
                    >
                      {t(`lab.scales.type.${option}`)}
                    </OptionButton>
                  );
                })}
              </div>
              {notice('type')}
            </>
          ),
        },
      ]}
      names={names}
      onNames={onNames}
      hint={scaleHint(t, state)}
      hintAction={hintAction}
    />
  );
}
