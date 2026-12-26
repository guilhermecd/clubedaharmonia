import { findSubstage } from '@clube/games';
import { useTranslation } from 'react-i18next';
import type { ClassTrailPartDto, ClassTrailStageDto } from '../../api/generated';
import { stageGoals, stageTitle, substageTitle } from '../../game-text/trail-text';
import { type Trail, trailName } from '../../game-text/trails';
import { tryLevelPath } from '../../pages/trial-paths';
import { ButtonLink, Checkbox, Pill } from '../atoms';
import { ClassProgressBar, GoalList } from '../molecules';
import { type Column, DataTable } from './DataTable';
import { TrailPanel } from './TrailPanel';

/** What a checkbox stands for: "T2.3", "T2" or "Trilha 1", with the parts that can be released in it. */
export interface ReleaseTarget {
  name: string;
  parts: readonly ClassTrailPartDto[];
}

type Row = { id: string; stage: ClassTrailStageDto; part?: ClassTrailPartDto };

const readyParts = (stage: ClassTrailStageDto) => stage.parts.filter((p) => p.ready);

/**
 * One trail of the class: a checkbox releases a part, a whole stage or the whole trail to
 * everyone, at once. Opening a stage shows what it trains and its parts, each one with a way to try it.
 */
export function ReleaseTable({
  classroomId,
  trail,
  stages: all,
  openStages,
  onToggleStage,
  onToggle,
}: {
  classroomId: string;
  trail: Trail;
  stages: readonly ClassTrailStageDto[];
  openStages: ReadonlySet<string>;
  onToggleStage: (stage: string) => void;
  onToggle: (target: ReleaseTarget) => void;
}) {
  const { t } = useTranslation();
  const stages = all.filter((s) => trail.stages.some((x) => x.id === s.stage));
  const parts = stages.flatMap(readyParts);
  const releasedStages = stages.filter((s) => readyParts(s).length > 0 && readyParts(s).every((p) => p.released));

  const box = (target: ReleaseTarget) => {
    const released = target.parts.filter((p) => p.released).length;
    const every = released > 0 && released === target.parts.length;
    return (
      <Checkbox
        label={t('teaching.trail.release', { name: target.name })}
        checked={every}
        mixed={released > 0 && !every}
        disabled={target.parts.length === 0}
        onChange={() => onToggle(target)}
      />
    );
  };

  const columns: Column<Row>[] = [
    {
      id: 'released',
      header: t('teaching.trail.columnReleased'),
      lead: true,
      cell: ({ stage, part }) =>
        box(part ? { name: part.substage, parts: [part] } : { name: stage.stage, parts: readyParts(stage) }),
    },
    {
      id: 'stage',
      header: t('teaching.trail.columnStage'),
      primary: true,
      cell: ({ stage, part }) =>
        part ? (
          <span className="flex flex-col py-2">
            <span>
              {part.substage} {substageTitle(t, part.substage)}
            </span>
            <span className="text-base font-normal text-texto-secundario">
              {t('trial.levelCount', { count: findSubstage(part.substage)?.substage.levels ?? 1 })}
            </span>
          </span>
        ) : (
          `${stage.stage} · ${stageTitle(t, stage.stage)}`
        ),
    },
    {
      id: 'class',
      header: t('teaching.trail.columnClass'),
      cell: ({ stage, part }) =>
        stage.parts.length === 0 ? (
          <Pill tone="neutral" className="text-base!">
            {t('trails.comingSoon')}
          </Pill>
        ) : (
          <ClassProgressBar counts={part ?? stage} />
        ),
    },
    {
      id: 'numbers',
      header: t('teaching.trail.columnNumbers'),
      hideOnMobile: true,
      cell: ({ stage, part }) => {
        if (stage.parts.length === 0) return null;
        const c = part ?? stage;
        return (
          // the bar next to it already says these numbers with words
          <span aria-hidden="true" className="whitespace-nowrap tabular-nums">
            {c.doneCount} · {c.inProgressCount} · {c.notStartedCount}
          </span>
        );
      },
    },
    {
      id: 'try',
      header: t('teaching.trail.columnAction'),
      hideHeader: true,
      align: 'right',
      cell: ({ part }) =>
        part?.ready ? (
          <ButtonLink
            to={tryLevelPath(classroomId, part.substage)}
            aria-label={t('trial.tryPart', { part: part.substage })}
            className="px-4! text-base! whitespace-nowrap"
          >
            {t('trial.try')}
          </ButtonLink>
        ) : null,
    },
  ];

  return (
    <TrailPanel
      trail={trail}
      detail={
        stages.length === 0
          ? t('trails.noStagesShort')
          : `${t('trails.stages', { count: stages.length })} · ${t('teaching.trail.releasedStages', { count: releasedStages.length })}`
      }
      lead={box({ name: t('trails.short', { number: trail.number }), parts })}
    >
      <DataTable
        rows={stages.map((stage): Row => ({ id: stage.stage, stage }))}
        columns={columns}
        getRowId={(r) => r.id}
        caption={trailName(t, trail)}
        empty={null}
        childRows={{
          of: ({ stage, part }) => (part ? [] : stage.parts.map((p): Row => ({ id: p.substage, stage, part: p }))),
          isOpen: (r) => openStages.has(r.id),
          onToggle: (r) => onToggleStage(r.id),
          // what the stage trains, in the student's words (the official objectives stay in the sheets)
          intro: ({ stage, part }) =>
            part ? null : <GoalList title={t('teaching.trail.classGoalsTitle')} items={stageGoals(t, stage.stage)} />,
        }}
      />
    </TrailPanel>
  );
}
