import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import {
  getGetClassTrailQueryKey,
  getGetStudentReportQueryKey,
  useGetStudentReport,
  useUnlockTrail,
} from '../api/generated';
import { reviewItemText } from '../game-text/review-text';
import { substageTitle } from '../game-text/trail-text';
import { Alert, Button, Card, Heading } from '../components/atoms';
import { StatCard } from '../components/molecules';
import { StudentRoundsTable } from '../components/organisms';
import { TeacherTemplate } from '../components/templates';

/** One student for the teacher: where they are, the task, this week, the Revisão and the last rounds. */
export function StudentReportPage() {
  const { t } = useTranslation();
  const { classroomId = '', studentId = '' } = useParams();
  const queryClient = useQueryClient();
  const report = useGetStudentReport(classroomId, studentId);
  const [opened, setOpened] = useState<string>();
  const unlock = useUnlockTrail<unknown>({
    mutation: {
      onSuccess: async (_, variables) => {
        setOpened(variables.data.substage);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetStudentReportQueryKey(classroomId, studentId) }),
          queryClient.invalidateQueries({ queryKey: getGetClassTrailQueryKey(classroomId) }),
        ]);
      },
    },
  });
  const back = { to: `/teacher/classrooms/${classroomId}/trail`, label: t('teaching.student.back') };

  if (report.isError) {
    return (
      <TeacherTemplate title={t('teaching.student.notFound')} back={back}>
        <Alert>{t('teaching.student.notFound')}</Alert>
      </TeacherTemplate>
    );
  }
  const r = report.data;
  return (
    <TeacherTemplate title={r?.nickname ?? t('common.loading')} back={back}>
      {r && (
        <>
          <p className="-mt-3 max-w-prose text-base text-texto-secundario">
            {t('teaching.student.onlyNickname', { classroom: r.classroomName })}
          </p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
            <StatCard
              label={t('teaching.student.where')}
              value={
                r.place
                  ? t('teaching.student.whereValue', { part: r.place.substage, level: r.place.level })
                  : t('teaching.student.whereNone')
              }
            />
            <StatCard
              label={r.task ? t('teaching.student.task', { stage: r.task.stage }) : t('teaching.student.noTask')}
              value={
                r.task
                  ? t('teaching.student.taskValue', { done: r.task.doneParts, total: r.task.totalParts })
                  : t('teaching.student.noTaskValue')
              }
            />
            <StatCard
              label={t('teaching.student.week')}
              value={t('teaching.student.weekValue', { count: r.daysThisWeek, minutes: r.minutesThisWeek })}
            />
            <StatCard
              label={t('teaching.student.review')}
              value={t('teaching.student.reviewValue', { count: r.reviewCount })}
            />
          </div>

          <StudentRoundsTable rounds={r.rounds} />

          <Card className="flex flex-col gap-3">
            <Heading level={2} size="section">
              {t('teaching.student.mostMissed')}
            </Heading>
            {r.mostMissed.length === 0 ? (
              <p className="text-base text-texto-secundario">{t('teaching.student.noMissed')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {r.mostMissed.map((item) => {
                  const text = reviewItemText(t, item, true);
                  return (
                    <li key={item.id} className="flex flex-col border-t border-borda pt-3 first:border-0 first:pt-0">
                      <span className="text-sm leading-5 text-texto-secundario">
                        {text.label}
                        {text.origin ? ` · ${text.origin}` : ''}
                      </span>
                      <span className="text-base leading-6 font-bold text-texto">
                        {text.subject}
                        {text.context ? ` · ${text.context}` : ''}
                      </span>
                      <span className="text-sm leading-5 text-texto">{text.lastAnswer}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {opened && (
            <p role="status" className="text-base font-semibold text-texto">
              {t('teaching.student.openedNext', { part: opened, nickname: r.nickname })}
            </p>
          )}
          {r.nextSubstage && (
            <Button
              className="self-start"
              loading={unlock.isPending}
              onClick={() =>
                unlock.mutate({ classroomId, data: { substage: r.nextSubstage!, studentIds: [studentId] } })
              }
            >
              {t('teaching.student.openNext', {
                part: `${r.nextSubstage} · ${substageTitle(t, r.nextSubstage)}`,
                nickname: r.nickname,
              })}
            </Button>
          )}
        </>
      )}
    </TeacherTemplate>
  );
}
