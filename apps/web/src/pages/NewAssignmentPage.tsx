import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import {
  getGetClassTrailQueryKey,
  getGetCurrentAssignmentQueryKey,
  useCreateAssignment,
  useGetAssignmentDraft,
} from '../api/generated';
import { taskStages, useOpenTrail } from '../api/open-trail';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/atoms';
import { AssignmentForm, AssignmentPreview, type TaskStage, defaultDueDate } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';

/** "Passar tarefa": the form on the left, what the student sees on the right. */
export function NewAssignmentPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [chosen, setChosen] = useState<TaskStage>();
  const trail = useOpenTrail();
  const stages = trail && taskStages(trail);
  // starts on T2, the first stage with notes, or on the first one open here
  const stage = chosen ?? (stages && !stages.includes('T2') ? stages[0] : undefined) ?? 'T2';
  const [preview, setPreview] = useState<{ substages: string[]; dueDate: string } | null>(null);
  const draft = useGetAssignmentDraft(classroomId, { stage });
  const backTo = `/teacher/classrooms/${classroomId}`;
  const create = useCreateAssignment<unknown>({
    mutation: {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCurrentAssignmentQueryKey(classroomId) }),
          queryClient.invalidateQueries({ queryKey: getGetClassTrailQueryKey(classroomId) }),
        ]);
        void navigate(backTo);
      },
    },
  });

  const parts = preview?.substages ?? draft.data?.parts.filter((p) => p.ready && !p.doneByAll).map((p) => p.substage);
  return (
    <TeacherTemplate title={t('teaching.task.title')}>
      {draft.isError && <Alert>{t('classroom.notFound')}</Alert>}
      {draft.data && stages?.length === 0 && <p className="max-w-prose text-base leading-6">{t('trails.noneOpen')}</p>}
      {draft.data && stages && stages.length > 0 && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,65ch)_minmax(0,45ch)]">
          <AssignmentForm
            stages={stages}
            // a new stage starts a new form: its parts come checked again
            key={draft.data.stage}
            draft={draft.data}
            stage={stage}
            onStageChange={(next) => {
              setChosen(next);
              setPreview(null);
            }}
            onChange={setPreview}
            onSubmit={(data) => create.mutate({ classroomId, data })}
            onCancel={() => void navigate(backTo)}
            saving={create.isPending}
            failed={create.isError}
          />
          <AssignmentPreview
            stage={stage}
            substages={parts ?? []}
            dueDate={preview?.dueDate ?? defaultDueDate()}
            teacherName={user?.name ?? ''}
          />
        </div>
      )}
    </TeacherTemplate>
  );
}
