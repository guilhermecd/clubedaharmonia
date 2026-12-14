import { estimateParts } from '@clube/games';
import { useTranslation } from 'react-i18next';
import { saoPauloDate } from '@clube/games';
import { teacherWithTitle } from '../../game-text/teacher-text';
import { dueDayText } from '../../game-text/date-text';
import { stageTitle } from '../../game-text/trail-text';
import { Card, Heading, Icon, Pill, ProgressBar } from '../atoms';

/**
 * "O que o aluno vê" next to the task form: the Trilha card with the task, and how long it
 * takes. The estimate uses the same sheets the API uses (packages/games).
 */
export function AssignmentPreview({
  stage,
  substages,
  dueDate,
  teacherName,
}: {
  stage: string;
  substages: readonly string[];
  dueDate: string;
  teacherName: string;
}) {
  const { t } = useTranslation();
  const estimate = estimateParts(substages);
  return (
    <aside aria-labelledby="task-preview" className="flex flex-col gap-3">
      <Heading level={2} size="section" id="task-preview">
        {t('teaching.task.preview')}
      </Heading>
      <Card className="flex flex-col gap-3 bg-fundo">
        <span className="flex items-center gap-3">
          <Icon name="trail" size={28} />
          <span className="flex flex-1 flex-col">
            <span className="flex flex-wrap items-center gap-2 text-xl leading-7 font-bold">
              {t('trail.trailCardTitle')}
              <Pill tone="task">{t('teaching.pill')}</Pill>
            </span>
            <span className="text-base leading-6 text-texto-secundario">
              {t('trail.stageCode', { stage, title: stageTitle(t, stage) })}
            </span>
          </span>
        </span>
        <ProgressBar value={0} label={t('trail.partsDone', { done: 0, total: Math.max(substages.length, 1) })} />
        {dueDate && (
          <span className="text-base leading-6 font-semibold text-destaque-texto">
            {t('teaching.teacherAsked', {
              teacher: teacherWithTitle(t, teacherName),
              day: dueDayText(dueDate, saoPauloDate(new Date())),
            })}
          </span>
        )}
      </Card>
      <p className="text-sm leading-5 text-texto-secundario">{t('teaching.task.previewNote')}</p>
      {estimate.parts > 0 && (
        <p className="text-base leading-6 text-texto">
          {t('teaching.task.estimate', {
            count: estimate.parts,
            rounds: estimate.rounds,
            min: estimate.minMinutes,
            max: estimate.maxMinutes,
          })}
          <span className="mt-1 block text-sm text-texto-secundario">{t('teaching.task.estimateHint')}</span>
        </p>
      )}
    </aside>
  );
}
