import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type AssignmentDto, getGetCurrentAssignmentQueryKey, useCancelAssignment } from '../../api/generated';
import { errorMessageKey } from '../../api/error-message';
import { weekdayDayMonth } from '../../game-text/date-text';
import { stageTitle, substageTitle } from '../../game-text/trail-text';
import { Alert, Button, Card, Heading, Pill } from '../atoms';

/**
 * "Tarefa da semana" on the class panel: what was asked, until when, and how many students
 * finished, are on it or have not started. The counts come from the API. "Cancelar tarefa" asks
 * before cancelling.
 */
export function AssignmentCard({ classroomId, assignment }: { classroomId: string; assignment: AssignmentDto | null }) {
  const { t } = useTranslation();
  if (!assignment) {
    return (
      <Card className="flex flex-col gap-1.5">
        <Heading level={2} size="section">
          {t('teaching.taskCard.title')}
        </Heading>
        <p className="text-base text-texto">{t('teaching.taskCard.none')}</p>
        <p className="text-sm text-texto-secundario">{t('teaching.taskCard.noneHint')}</p>
      </Card>
    );
  }
  const a = assignment;
  const total = a.doneCount + a.inProgressCount + a.notStartedCount;
  const day = weekdayDayMonth(a.dueDate);
  const segments = [
    { key: 'done', count: a.doneCount, bar: 'bg-acerto', tone: 'done' as const },
    { key: 'inProgress', count: a.inProgressCount, bar: 'bg-parcial', tone: 'partial' as const },
    { key: 'notStarted', count: a.notStartedCount, bar: 'bg-vazio-borda', tone: 'neutral' as const },
  ];
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} size="section">
          {t('teaching.taskCard.title')}
        </Heading>
        <span className="text-sm font-semibold text-texto-secundario">
          {a.overdue ? t('teaching.taskCard.overdue', { day }) : t('teaching.taskCard.due', { day })}
        </span>
      </div>
      <p className="text-base leading-6 text-texto">
        <strong>
          {a.stage} · {stageTitle(t, a.stage)}
        </strong>{' '}
        · {t('teaching.taskCard.parts', { count: a.substages.length })}
        {!a.allStudents && ` · ${t('teaching.taskCard.forSome', { count: total })}`}
      </p>
      <p className="max-w-prose text-sm leading-5 text-texto-secundario">
        {a.substages.map((s) => `${s} ${substageTitle(t, s)}`).join(' · ')}
      </p>
      {total > 0 && (
        <div className="flex h-3 overflow-hidden rounded-full bg-superficie" aria-hidden="true">
          {segments.map((s) =>
            s.count > 0 ? (
              <span key={s.key} className={s.bar} style={{ width: `${(100 * s.count) / total}%` }} />
            ) : null,
          )}
        </div>
      )}
      <ul className="flex flex-wrap gap-2">
        {segments.map((s) => (
          <li key={s.key}>
            <Pill tone={s.tone}>
              {t(`teaching.taskCard.${s.key}` as 'teaching.taskCard.done')}: {s.count}
            </Pill>
          </li>
        ))}
      </ul>
      <CancelTask key={a.id} classroomId={classroomId} assignmentId={a.id} stage={a.stage} />
    </Card>
  );
}

/** The quiet link that cancels the task, and its confirmation in the same place. */
function CancelTask({
  classroomId,
  assignmentId,
  stage,
}: {
  classroomId: string;
  assignmentId: string;
  stage: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelAssignment<unknown>({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCurrentAssignmentQueryKey(classroomId) }),
    },
  });

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-12 self-start text-sm font-semibold text-texto-secundario underline underline-offset-4 hover:text-texto"
      >
        {t('teaching.taskCard.cancel')}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-superficie p-3">
      <p className="text-base text-texto">
        <strong>{t('teaching.taskCard.cancelQuestion', { stage })}</strong> {t('teaching.taskCard.cancelText')}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => cancel.mutate({ classroomId, assignmentId })}
          loading={cancel.isPending}
          className="min-h-12 px-4 text-base"
        >
          {t('teaching.taskCard.cancelConfirm')}
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)} className="min-h-12 px-3 text-base">
          {t('teaching.taskCard.cancelKeep')}
        </Button>
      </div>
      {cancel.isError && <Alert>{t(errorMessageKey(cancel.error))}</Alert>}
    </div>
  );
}
