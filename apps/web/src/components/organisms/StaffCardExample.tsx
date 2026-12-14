import { type PitchedNote, midiOf, parsePitchedNote, toScientificPitch } from '@clube/theory';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { noteName } from '../../game-text/treble-reading-text';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';
import { PianoKeyboard, Staff } from '../molecules';

const p = parsePitchedNote;
/** Notes each card plays: a low and a high one (T3.2), the Sol (T3.3), the Dó central (T3.5). */
const CARD_NOTES: Readonly<Record<string, readonly PitchedNote[]>> = {
  'T3.2': [p('E4'), p('C5')],
  'T3.3': [p('G4')],
  'T3.5': [p('C4')],
};

/**
 * The pictures of the example cards of T3: two numbered staves (lines, spaces), two notes tied to the keyboard,
 * the treble clef drawing itself on the Sol line, and the Dó central. The notes sound when the
 * card opens and again with "Ouvir o exemplo".
 */
export function StaffCardExample({ substage }: { substage: string }) {
  const { t } = useTranslation();
  const askToListen = useListen();
  const [sounding, setSounding] = useState<number | undefined>();
  const notes = CARD_NOTES[substage];

  const play = useCallback(async () => {
    if (!notes) return;
    const events = notes.map((n, i) => ({
      at: i * 0.9,
      duration: 0.85,
      gain: 0.8,
      pitch: toScientificPitch(n),
      instrument: 'piano' as const,
    }));
    await stopSounds().catch(() => undefined);
    await playSound({ events }, setSounding).catch(() => undefined);
    setSounding(undefined);
  }, [notes]);

  useEffect(() => {
    // browsers block sound before the first tap: then the button plays it
    const activated = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    const timer = activated ? window.setTimeout(() => void play(), 400) : undefined;
    return () => {
      window.clearTimeout(timer);
      void stopSounds().catch(() => undefined);
    };
  }, [play]);

  if (substage === 'T3.1') {
    return (
      <>
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold">{t('staff.card.lines')}</p>
          <Staff notes={[]} clef={null} numbers="lines" label={t('staff.card.linesLabel')} />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold">{t('staff.card.spaces')}</p>
          <Staff notes={[]} clef={null} numbers="spaces" label={t('staff.card.spacesLabel')} />
        </div>
      </>
    );
  }
  if (!notes) return null;
  const staffNotes = notes.map((note, i) => ({ note, tone: sounding === i ? ('lit' as const) : undefined }));
  const listen = (
    <Button variant="secondary" fullWidth onClick={() => askToListen(() => void play())}>
      <span className="flex items-center justify-center gap-2">
        <Icon name="speaker" size={24} />
        {t('trail.card.listenExample')}
      </span>
    </Button>
  );
  if (substage === 'T3.3') {
    return (
      <>
        <div className="relative">
          <div aria-hidden="true">
            <Staff notes={[]} clef={null} litLine={2} label="" />
          </div>
          {/* the clef and its Sol appear from left to right, over the same staff */}
          <div className="absolute inset-0 animate-draw">
            <Staff notes={staffNotes} litLine={2} label={t('staff.card.clef')} />
          </div>
        </div>
        {listen}
      </>
    );
  }
  const pair = substage === 'T3.2';
  return (
    <>
      <Staff notes={staffNotes} label={t(pair ? 'staff.card.twoNotes' : 'staff.card.middleC')} />
      <PianoKeyboard
        // Dó central in the middle: one octave on each side
        view={{
          first: p(pair ? 'C4' : 'C3'),
          whiteKeys: pair ? 8 : 15,
          labels: false,
          lit: notes.map(midiOf),
        }}
        fit
        label={t(pair ? 'staff.card.twoKeys' : 'staff.card.middleCKey')}
        noteName={(n) => noteName(n.note)}
      />
      {listen}
    </>
  );
}
