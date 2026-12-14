import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  type ClassTrailStudentDto,
  getGetClassTrailQueryKey,
  useGetClassTrail,
  useGetClassroom,
  useUnlockTrail,
} from '../api/generated';
import { stageTitle } from '../game-text/trail-text';
import { Alert, Button, Card } from '../components/atoms';
import { SelectField } from '../components/molecules';
import { ClassTrailLegend, ClassTrailTable, TASK_STAGES, type TaskStage, TryPartsList } from '../components/organisms';
import { SignedInTemplate } from '../components/templates';
import { tryLevelPath } from './trial-paths';

/**
 * "Trilha da turma": every student × T1…T12, opening the next part or a stage for the class.
 * A click on T1, T2 or T3 lists its parts, for the teacher to try them (the stage is in the
 * address: leaving a round comes back to the same list).
 */
export function ClassTrailPage() {
  const { t } = useTranslation();
  const { classroomId = '' } = useParams();
  const queryClient = useQueryClient();
  const classroom = useGetClassroom(classroomId);
  const trail = useGetClassTrail(classroomId);
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const shown = TASK_STAGES.find((s) => s === search.get('stage'));
  const [openingFor, setOpeningFor] = useState<string>();
  const [showOpen, setShowOpen] = useState(false);
  const [stage, setStage] = useState<TaskStage>(TASK_STAGES[1]);
  const [message, setMessage] = useState<string>();
  const unlock = useUnlockTrail<unknown>({
    mutation: {
      onSuccess: async (result, variables) => {
        await queryClient.invalidateQueries({ queryKey: getGetClassTrailQueryKey(classroomId) });
        setOpeningFor(undefined);
        const student = trail.data?.students.find((s) => s.studentId === variables.data.studentIds?.[0]);
        setMessage(
          student
            ? t('teaching.student.openedNext', { part: variables.data.substage ?? '', nickname: student.nickname })
            : t('teaching.trail.opened', { count: result.opened }),
        );
      },
      onError: () => setOpeningFor(undefined),
    },
  });

  const openNext = (student: ClassTrailStudentDto) => {
    if (!student.nextSubstage) return;
    setOpeningFor(student.studentId);
    unlock.mutate({ classroomId, data: { substage: student.nextSubstage, studentIds: [student.studentId] } });
  };
  const openForClass = (event: FormEvent) => {
    event.preventDefault();
    unlock.mutate({ classroomId, data: { stage } });
  };

  return (
    <SignedInTemplate
      title={t('teaching.trail.title')}
      back={{ to: `/teacher/classrooms/${classroomId}`, label: classroom.data?.name ?? t('classroom.back') }}
      action={
        <Button variant="secondary" onClick={() => setShowOpen((v) => !v)} aria-expanded={showOpen}>
          {t('teaching.trail.openForClass')}
        </Button>
      }
      wide
    >
      <p className="-mt-3 text-base text-texto-secundario">{t('teaching.trail.subtitle')}</p>
      {showOpen && (
        <Card>
          <form onSubmit={openForClass} className="flex flex-wrap items-end gap-3">
            <div className="min-w-60 flex-1">
              <SelectField
                label={t('teaching.trail.openStage')}
                value={stage}
                onChange={(e) => setStage(e.target.value as TaskStage)}
              >
                {TASK_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {t('teaching.task.stageOption', { stage: s, title: stageTitle(t, s) })}
                  </option>
                ))}
              </SelectField>
            </div>
            <Button type="submit" loading={unlock.isPending && !openingFor}>
              {t('teaching.trail.openStageSubmit')}
            </Button>
          </form>
        </Card>
      )}
      {message && (
        <p role="status" className="text-base font-semibold text-texto">
          {message}
        </p>
      )}
      <ClassTrailLegend />
      <p className="text-base leading-6 text-texto">{t('trial.tableHint')}</p>
      {trail.isError && <Alert>{t('teaching.trail.loadError')}</Alert>}
      {trail.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {trail.data && (
        <ClassTrailTable
          classroomId={classroomId}
          students={trail.data.students}
          onOpenNext={openNext}
          opening={openingFor}
          shownStage={shown}
          onShowStage={(s) => setSearch(s === shown ? {} : { stage: s }, { replace: true })}
        />
      )}
      {trail.data && shown && (
        <TryPartsList stage={shown} onTry={(part) => void navigate(tryLevelPath(classroomId, part))} />
      )}
      <p className="text-sm leading-5 text-texto-secundario">{t('teaching.trail.note')}</p>
    </SignedInTemplate>
  );
}
