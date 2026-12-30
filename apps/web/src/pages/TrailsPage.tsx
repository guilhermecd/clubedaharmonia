import { type Stage, type Substage, minimumRounds, readySubstages } from '@clube/games';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { taskStages, useOpenTrail } from '../api/open-trail';
import { ButtonLink, LoadingText, Pill } from '../components/atoms';
import { type Column, DataTable, TrailPanel } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';
import { gameName, stageTitle, substageTitle } from '../game-text/trail-text';
import { trailName, trailsOf } from '../game-text/trails';
import { tryLevelPath } from './trial-paths';

type Row = { id: string; stage: Stage; part?: Substage };

/**
 * "Trilhas": what exists in the app, to consult and to try, with or without a class. Releasing to
 * students is done inside each class.
 */
export function TrailsPage() {
  const { t } = useTranslation();
  // the stages open here, as the API says
  const openTrail = useOpenTrail();
  // back from trying a part, its stage is still open
  const [search] = useSearchParams();
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(search.getAll('stage')));
  const toggle = (id: string) =>
    setOpen((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const columns: Column<Row>[] = [
    {
      id: 'stage',
      header: t('trails.columnStage'),
      primary: true,
      cell: ({ stage, part }) =>
        part ? `${part.id} ${substageTitle(t, part.id)}` : `${stage.id} · ${stageTitle(t, stage.id)}`,
    },
    {
      id: 'content',
      header: t('trails.columnContent'),
      cell: ({ stage, part }) => {
        if (part) return `${gameName(t, part.game)} · ${t('trial.levelCount', { count: part.levels })}`;
        return stage.substages.length > 0 ? t('trails.parts', { count: stage.substages.length }) : null;
      },
    },
    {
      id: 'rounds',
      header: t('trails.columnRounds'),
      align: 'right',
      cell: ({ stage, part }) => {
        const parts = part ? [part] : readySubstages(stage);
        return parts.length > 0 ? parts.reduce((sum, p) => sum + minimumRounds(p), 0) : null;
      },
    },
    {
      id: 'status',
      header: t('trails.columnStatus'),
      cell: ({ stage, part }) => {
        const ready = part ? part.assetsReady : readySubstages(stage).length > 0;
        return (
          <Pill tone={ready ? 'done' : 'neutral'} className="text-base!">
            {t(ready ? 'trails.ready' : 'trails.comingSoon')}
          </Pill>
        );
      },
    },
    {
      id: 'try',
      header: t('trails.columnAction'),
      hideHeader: true,
      align: 'right',
      cell: ({ part }) =>
        part?.assetsReady ? (
          <ButtonLink
            to={tryLevelPath(undefined, part.id)}
            aria-label={t('trial.tryPart', { part: part.id })}
            className="px-4! text-base! whitespace-nowrap"
          >
            {t('trial.try')}
          </ButtonLink>
        ) : null,
    },
  ];

  return (
    <TeacherTemplate title={t('trails.title')} subtitle={t('trails.subtitle')}>
      {!openTrail && <LoadingText />}
      {openTrail && taskStages(openTrail).length === 0 && (
        <p className="max-w-prose text-base leading-6">{t('trails.noneOpen')}</p>
      )}
      {openTrail &&
        trailsOf(openTrail).map((trail) => (
          <TrailPanel
            key={trail.number}
            trail={trail}
            detail={
              trail.stages.length === 0
                ? t('trails.noStagesShort')
                : `${t('trails.stages', { count: trail.stages.length })} · ${t('trails.readyCount', {
                    count: trail.stages.filter((s) => readySubstages(s).length > 0).length,
                  })}`
            }
          >
            <DataTable
              rows={trail.stages.map((stage): Row => ({ id: stage.id, stage }))}
              columns={columns}
              getRowId={(r) => r.id}
              caption={trailName(t, trail)}
              empty={null}
              childRows={{
                of: ({ stage, part }) => (part ? [] : stage.substages.map((p): Row => ({ id: p.id, stage, part: p }))),
                isOpen: (r) => open.has(r.id),
                onToggle: (r) => toggle(r.id),
              }}
            />
          </TrailPanel>
        ))}
    </TeacherTemplate>
  );
}
