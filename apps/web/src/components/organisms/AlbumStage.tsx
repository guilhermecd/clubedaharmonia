import { useTranslation } from 'react-i18next';
import { dayMonth } from '../../game-text/date-text';
import { stageStampLabel, stageTitle, stampLabel, substageTitle } from '../../game-text/trail-text';
import { Heading, Stamp, StampSlot } from '../atoms';

/**
 * One page of "Meu álbum musical" (Fase 9.2): a stage, its special sticker at the top and a place
 * for each part, in trail order. A sticker earned shows its drawing, the part and the day; a place
 * still empty shows the dashed outline and the part's number, discreet, without counting what is
 * missing.
 */
export function AlbumStage({
  stage,
  parts,
  earned,
  stageEarnedOn,
}: {
  stage: string;
  /** How many parts the stage has. */
  parts: number;
  /** Day each part was earned, by code ("T2.3"). */
  earned: ReadonlyMap<string, string>;
  /** Day the stage's sticker was earned, if it was. */
  stageEarnedOn?: string | undefined;
}) {
  const { t } = useTranslation();
  const headingId = `album-${stage}`;
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-3xl border border-borda bg-superficie p-4 md:p-5"
      data-album-stage={stage}
    >
      <div className="flex items-center gap-4">
        {stageEarnedOn ? (
          <Stamp tier="stage" code={stage} size={88} label={stageStampLabel(t, stage)} />
        ) : (
          <StampSlot tier="stage" code={stage} size={88} label={t('trail.stamps.stageSlot', { stage })} />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <Heading level={2} size="card" id={headingId}>
            {`${stage} · ${stageTitle(t, stage)}`}
          </Heading>
          <p className="text-base leading-6 text-texto-secundario">
            {stageEarnedOn
              ? `${t('trail.stamps.stage', { stage })} · ${dayMonth(stageEarnedOn)}`
              : t('trail.stamps.stageSlotHint')}
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
        {Array.from({ length: parts }, (_, i) => {
          const code = `${stage}.${i + 1}`;
          const day = earned.get(code);
          return (
            <li
              key={code}
              className={`flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-center ${day ? 'bg-fundo' : ''}`}
              data-sticker={code}
              data-earned={day ? true : undefined}
            >
              {day ? (
                <Stamp code={code} size={96} label={stampLabel(t, code)} />
              ) : (
                <StampSlot
                  code={code}
                  size={96}
                  label={t('trail.stamps.slot', { number: i + 1, name: substageTitle(t, code) })}
                />
              )}
              <span className={`text-base leading-6 ${day ? 'font-semibold' : 'text-texto-secundario'}`}>
                {substageTitle(t, code)}
              </span>
              {day && <span className="text-base leading-6 text-texto-secundario">{dayMonth(day)}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
