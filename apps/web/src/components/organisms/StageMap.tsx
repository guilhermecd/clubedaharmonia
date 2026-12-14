import { useTranslation } from 'react-i18next';
import type { TrailStageDto } from '../../api/generated';
import { Heading } from '../atoms';
import { StageRow } from '../molecules';
import { blockName, stageTitle } from '../../game-text/trail-text';

/** The 12 stages of phase 1 grouped by block, each in its state. */
export function StageMap({ stages }: { stages: readonly TrailStageDto[] }) {
  const { t } = useTranslation();
  const blocks = [...new Set(stages.map((s) => s.block))];

  const detail = (stage: TrailStageDto, index: number) => {
    switch (stage.state) {
      case 'done':
        return t('trail.done');
      case 'open': {
        const part = stage.currentNumber
          ? t('trail.partOf', { number: stage.currentNumber, total: stage.substageCount })
          : t('trail.partsDone', { done: stage.doneCount, total: stage.substageCount });
        return stage.openedByTeacher ? `${part} · ${t('trail.openedByTeacherShort')}` : part;
      }
      case 'locked':
        return index > 0 ? t('trail.opensAfter', { stage: stages[index - 1]!.stage }) : '';
      default:
        return t('trail.comingSoon');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {blocks.map((block) => (
        <section key={block} aria-labelledby={`block-${block}`} className="flex flex-col gap-2">
          <Heading level={2} size="card" id={`block-${block}`} className="text-texto-secundario">
            {t('trail.blockLabel', { block, name: blockName(t, block) })}
          </Heading>
          {stages.map((stage, index) =>
            stage.block === block ? (
              <StageRow
                key={stage.stage}
                state={stage.state}
                code={stage.stage}
                number={index + 1}
                title={stageTitle(t, stage.stage)}
                detail={detail(stage, index)}
                {...(stage.state === 'done' || stage.state === 'open' ? { to: `/student/trail/${stage.stage}` } : {})}
              />
            ) : null,
          )}
        </section>
      ))}
    </div>
  );
}
