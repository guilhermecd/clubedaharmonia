import { levelSpec, levelsOf, rhythmSound } from '@clube/games';
import { type RhythmGroup, parsePitchedNote } from '@clube/theory';
import { useTranslation } from 'react-i18next';
import { playSound, stopSounds } from '../../audio/sounds';
import { lineLabel } from '../../game-text/rhythm-text';
import { useListen } from '../../settings/sound-notice';
import { Button, Icon } from '../atoms';
import { RhythmLine, Staff } from '../molecules';

const g = (figure: RhythmGroup['figure'], count = 1, rest = false): RhythmGroup => ({ figure, rest, count });

/**
 * What each card of T5 (CARTOES-PEDAGOGICOS.md) draws: one line, or two that last the same; the
 * cards about listening also play the first line, after the 4 clicks of the count-in.
 */
/** Two lines that last the same are joined by =; O16's two lines are different rhythms (≠). */
const DRAWN: Readonly<
  Record<string, { lines: readonly (readonly RhythmGroup[])[]; sound?: boolean; different?: boolean }>
> = {
  O01: { lines: [[g('half')], [g('quarter'), g('quarter')]], sound: true },
  O02: { lines: [[g('half')]] },
  O03: { lines: [[g('eighth'), g('eighth')], [g('eighth', 2)]] },
  O05: { lines: [[g('half'), g('half')], [g('whole')]] },
  O06: { lines: [[g('eighth', 2)], [g('quarter')]] },
  O07: { lines: [[g('sixteenth', 2)], [g('eighth')]] },
  O08: { lines: [[g('half')], [g('quarter'), g('quarter')]] },
  O09: { lines: [[g('eighth', 4)], [g('half')]] },
  O10: { lines: [[g('half', 1, true)]] },
  O11: { lines: [[g('whole', 1, true)]] },
  O12: { lines: [[g('half'), g('quarter')]] },
  O13: { lines: [[g('quarter'), g('eighth', 2)]] },
  O14: { lines: [[g('quarter'), g('eighth', 2), g('quarter', 1, true)]] },
  O15: { lines: [[g('half')]], sound: true },
  O16: {
    lines: [
      [g('quarter'), g('eighth', 2), g('quarter'), g('quarter')],
      [g('eighth', 2), g('quarter'), g('quarter'), g('quarter')],
    ],
    sound: true,
    different: true,
  },
  O17: { lines: [[g('quarter'), g('quarter', 1, true), g('eighth', 2), g('quarter')]], sound: true },
};
/** O04: a note under the 3rd line, its stem up and on the right. */
const STEM_NOTE = parsePitchedNote('E4');

/** The objectives of a part, one per level ("T5-O05" → "O05"). */
const objectivesOf = (substage: string) =>
  Array.from({ length: levelsOf(substage) }, (_, i) => levelSpec(substage, i + 1)?.objective.replace(/^T5-/, '') ?? '');

/**
 * T5 · the cards of a part: one per level, each with a short text, a solved example and its
 * drawing (and its sound when the card is about listening). Nothing to answer, nothing scored.
 */
export function RhythmCardExample({ substage }: { substage: string }) {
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
  // the card's texts, by its objective (rhythm.cards.O01...)
  const text = (part: 'title' | 'text' | 'example') =>
    (t as unknown as (key: string) => string)(`rhythm.cards.${objective}.${part}`);
  const askToListen = useListen();
  const drawn = DRAWN[objective];
  const lines = drawn?.lines ?? [];
  // the lines one after the other, each after its count-in
  const play = async () => {
    await stopSounds().catch(() => undefined);
    for (const line of lines) await playSound(rhythmSound(line, 4)).catch(() => undefined);
  };
  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-borda p-4" aria-label={text('title')}>
      <h2 className="text-xl leading-7 font-extrabold">{text('title')}</h2>
      <p className="text-lg leading-7">{text('text')}</p>
      {objective === 'O04' && (
        <Staff
          clef="treble"
          label={t('rhythm.labels.noteHeadStem', { way: t('rhythm.labels.stemWay.up') })}
          notes={[{ note: STEM_NOTE, figure: 'quarter', stem: { direction: 'up', side: 'right' } }]}
        />
      )}
      {lines.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {lines.map((line, i) => (
            <span key={i} className="flex items-center gap-3">
              {i > 0 && (
                <span aria-hidden="true" className="text-2xl font-extrabold">
                  {drawn?.different ? '≠' : '='}
                </span>
              )}
              <RhythmLine groups={line} label={lineLabel(t, line)} />
            </span>
          ))}
        </div>
      )}
      <p className="text-lg leading-7">
        <strong>{t('rhythm.cards.exampleLabel')}:</strong> {text('example')}
      </p>
      {drawn?.sound && (
        <Button variant="secondary" fullWidth onClick={() => askToListen(() => void play())}>
          <span className="flex items-center justify-center gap-2">
            <Icon name="speaker" size={24} />
            {t('rhythm.cards.listen')}
          </span>
        </Button>
      )}
    </section>
  );
}
