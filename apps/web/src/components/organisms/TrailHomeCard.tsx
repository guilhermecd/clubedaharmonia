import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { saoPauloDate } from '@clube/games';
import type { StudentAssignmentDto, TrailPositionDto } from '../../api/generated';
import { dueDayText } from '../../game-text/date-text';
import { teacherWithTitle } from '../../game-text/teacher-text';
import { Icon, Pill, ProgressBar } from '../atoms';
import { stageTitle, substageTitle } from '../../game-text/trail-text';

/**
 * The trail on the student's start screen: the current stage, the part being played and
 * how much of the stage is done. Opens the trail map. With a teacher's task, a "Tarefa" pill
 * and who asked until when (the API already led `current` to the task's stage).
 */
export function TrailHomeCard({
  current,
  assignment = null,
}: {
  current: TrailPositionDto | null;
  assignment?: StudentAssignmentDto | null | undefined;
}) {
  const { t } = useTranslation();
  const today = saoPauloDate(new Date());
  const teacher = teacherWithTitle(t, assignment?.teacherName ?? '');
  return (
    <Link
      to="/student/trail"
      className="flex flex-col gap-3 rounded-3xl border border-borda bg-superficie px-5 py-4.5 text-texto transition-colors hover:border-destaque"
    >
      <span className="flex items-center gap-3">
        <Icon name="trail" size={28} />
        <span className="flex flex-1 flex-col">
          <span className="flex flex-wrap items-center gap-2 text-xl leading-7 font-bold">
            {t('trail.trailCardTitle')}
            {assignment && <Pill tone="task">{t('teaching.pill')}</Pill>}
          </span>
          <span className="text-base leading-6 text-texto-secundario">
            {current
              ? t('trail.stageCode', { stage: current.stage, title: stageTitle(t, current.stage) })
              : t('trail.allDone')}
          </span>
        </span>
        <Icon name="forward" className="text-texto-secundario" />
      </span>
      {current && (
        <span className="flex flex-col gap-2">
          <span className="text-base leading-6 font-semibold">
            {t('trail.partOf', { number: current.substageNumber, total: current.substageCount })} ·{' '}
            {substageTitle(t, current.substage)}
          </span>
          <ProgressBar
            value={current.doneCount / current.substageCount}
            label={t('trail.partsDone', { done: current.doneCount, total: current.substageCount })}
          />
        </span>
      )}
      {assignment && (
        <span className="flex flex-col text-base leading-6">
          <span className="font-semibold text-destaque-texto">
            {assignment.dueDate === today
              ? t('teaching.teacherAskedToday', { teacher })
              : t('teaching.teacherAsked', { teacher, day: dueDayText(assignment.dueDate, today) })}
          </span>
          <span className="text-texto-secundario">
            {t('teaching.taskParts', { done: assignment.doneCount, total: assignment.substages.length })}
          </span>
        </span>
      )}
    </Link>
  );
}
