import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import {
  getGetClassTrailQueryKey,
  getGetCurrentAssignmentQueryKey,
  useCreateAssignment,
  useGetAssignmentDraft,
  useGetClassroom,
} from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/atoms';
import {
  AssignmentForm,
  AssignmentPreview,
  TASK_STAGES,
  type TaskStage,
  defaultDueDate,
} from '../components/organisms';
import { SignedInTemplate } from '../components/templates';

/** "Passar tarefa": the form on the left, what the student sees on the right. */
export function NewAssignmentPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [stage, setStage] = useState<TaskStage>(TASK_STAGES[1]);
  const [preview, setPreview] = useState<{ substages: string[]; dueDate: string } | null>(null);
  const classroom = useGetClassroom(classroomId);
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
    <SignedInTemplate
      title={t('teaching.task.title')}
      back={{ to: backTo, label: classroom.data?.name ?? t('classroom.back') }}
      wide
    >
      {draft.isError && <Alert>{t('classroom.notFound')}</Alert>}
      {draft.data && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <AssignmentForm
            // a new stage starts a new form: its parts come checked again
            key={draft.data.stage}
            draft={draft.data}
            stage={stage}
            onStageChange={(next) => {
              setStage(next);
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
    </SignedInTemplate>
  );
}
