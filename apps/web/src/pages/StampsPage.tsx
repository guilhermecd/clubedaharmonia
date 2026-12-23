import { useTranslation } from 'react-i18next';
import { type StampDto, useGetStamps } from '../api/generated';
import { Alert, Heading, LoadingText, Stamp } from '../components/atoms';
import { StudentTemplate } from '../components/templates';
import { dayMonth } from '../game-text/date-text';
import { stageTitle, stampLabel, substageTitle } from '../game-text/trail-text';

/**
 * "Meus carimbos" (gamificação v1): the stamps the student has, by stage, with the part and the
 * day. Only what they earned: no percentage and no list of what is missing.
 */
export function StampsPage() {
  const { t } = useTranslation();
  const stamps = useGetStamps();
  const byStage = new Map<string, StampDto[]>();
  for (const stamp of stamps.data?.stamps ?? []) byStage.set(stamp.stage, [...(byStage.get(stamp.stage) ?? []), stamp]);

  return (
    <StudentTemplate back={{ to: '/student/trail', label: t('trail.name') }} crumb={t('trail.name')}>
      <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">{t('trail.stamps.title')}</h1>
      {stamps.isPending && <LoadingText />}
      {stamps.isError && <Alert>{t('trail.stamps.loadError')}</Alert>}
      {stamps.data && byStage.size === 0 && <p className="text-lg leading-7">{t('trail.stamps.empty')}</p>}
      {[...byStage].map(([stage, list]) => (
        <section key={stage} aria-labelledby={`stamps-${stage}`} className="flex flex-col gap-3">
          <Heading level={2} size="card" id={`stamps-${stage}`}>
            {`${stage} · ${stageTitle(t, stage)}`}
          </Heading>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
            {list.map((stamp) => (
              <li
                key={stamp.substage}
                className="flex flex-col items-center gap-2 rounded-3xl border border-borda bg-superficie px-3 py-4 text-center"
              >
                <Stamp substage={stamp.substage} size={96} label={stampLabel(t, stamp.substage)} />
                <span className="text-base leading-6 font-semibold">{substageTitle(t, stamp.substage)}</span>
                <span className="text-base leading-6 text-texto-secundario">{dayMonth(stamp.earnedOn)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </StudentTemplate>
  );
}
