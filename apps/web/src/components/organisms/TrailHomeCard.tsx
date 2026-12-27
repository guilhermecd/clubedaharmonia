import { useTranslation } from 'react-i18next';
import { saoPauloDate } from '@clube/games';
import type { StudentAssignmentDto, TrailPositionDto } from '../../api/generated';
import { dueDayText } from '../../game-text/date-text';
import { teacherWithTitle } from '../../game-text/teacher-text';
import { stagePath } from '../../pages/trail-paths';
import { ButtonLink, Icon, Pill, ProgressBar } from '../atoms';
import { stageTitle, substageTitle } from '../../game-text/trail-text';

/**
 * The trail on the student's start screen, its main action: the current stage, the part being
 * played and how much of the stage is done, with the screen's only orange button, "Continuar",
 * to the current stage (the whole trail done: to the trail map), and a plain link to the map. With a teacher's task, a
 * "Tarefa" pill and who asked until when (the API already led `current` to the task's stage).
 * A section, not a link: the button is the only thing to tap.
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
    <section
      aria-labelledby="trail-card-title"
      className="flex flex-col gap-3 rounded-3xl border border-borda bg-superficie px-5 py-4.5 text-texto"
    >
      <span className="flex items-center gap-3">
        <Icon name="trail" size={28} />
        <span className="flex flex-1 flex-col">
          <span className="flex flex-wrap items-center gap-2 text-xl leading-7 font-bold">
            <h2 id="trail-card-title">{t('trail.trailCardTitle')}</h2>
            {assignment && <Pill tone="task">{t('teaching.pill')}</Pill>}
          </span>
          <span className="text-base leading-6 text-texto-secundario">
            {current
              ? t('trail.stageCode', { stage: current.stage, title: stageTitle(t, current.stage) })
              : t('trail.allDone')}
          </span>
        </span>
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
      <ButtonLink
        variant="accent"
        to={current ? stagePath(current.stage) : '/student/trail'}
        className="w-full text-lg"
      >
        {current ? t('trail.continue') : t('trail.openMap')}
      </ButtonLink>
      {current && (
        // the map (every stage, and "Meu álbum musical") stays one tap away, without a second filled button
        <ButtonLink variant="ghost" to="/student/trail" className="self-center">
          {t('trail.openMap')}
        </ButtonLink>
      )}
    </section>
  );
}
