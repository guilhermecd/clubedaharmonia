import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Trail, trailName } from '../../game-text/trails';
import { Card, Icon, Pill } from '../atoms';

/** One trail, with its name on a header that opens and closes what is inside (its table of stages). */
export function TrailPanel({
  trail,
  detail,
  lead,
  children,
}: {
  trail: Trail;
  /** The line under the name: "12 etapas · 3 liberadas". */
  detail: string;
  /** Before the name: the checkbox of the whole trail. */
  lead?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(trail.number === 1);
  const hasStages = trail.stages.length > 0;
  // in use only with a stage open in this environment
  const inUse = trail.stages.some((stage) => stage.substages.length > 0);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <Card padding="none">
        <div className="flex items-center gap-1 p-2">
          {lead}
          <h2 className="min-w-0 flex-1">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-2 py-1 text-left hover:bg-superficie"
            >
              <Icon
                name="down"
                className={`shrink-0 text-texto-secundario transition-transform motion-reduce:transition-none ${open ? '' : '-rotate-90'}`}
              />
              <span className="flex min-w-40 flex-1 flex-col">
                <span id={id} className="text-lg leading-6 font-bold text-texto">
                  {trailName(t, trail)}
                </span>
                <span className="text-base leading-6 font-normal text-texto-secundario">{detail}</span>
              </span>
              <Pill tone={inUse ? 'done' : 'neutral'} className="text-base! max-sm:ml-9">
                {t(inUse ? 'trails.inUse' : 'trails.comingSoon')}
              </Pill>
            </button>
          </h2>
        </div>
      </Card>
      {open &&
        (hasStages ? children : <p className="px-4 py-2 text-base text-texto-secundario">{t('trails.noStages')}</p>)}
    </section>
  );
}
