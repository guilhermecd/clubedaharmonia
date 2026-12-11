import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/error-message';
import { type ClassroomStudentDto, useResetStudentPin } from '../../api/generated';
import { Alert, Button } from '../atoms';

/** Students of a classroom; the teacher can give any of them a new PIN. */
export function StudentList({
  classroomId,
  students,
}: {
  classroomId: string;
  students: readonly ClassroomStudentDto[];
}) {
  const { t, i18n } = useTranslation();
  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' });

  if (students.length === 0) return <p className="text-texto-secundario">{t('classroom.noStudents')}</p>;

  return (
    <ul className="divide-y divide-borda rounded-2xl border border-borda bg-superficie-elevada">
      {students.map((student) => (
        <StudentRow
          key={student.studentId}
          classroomId={classroomId}
          student={student}
          joinedAt={dateFormat.format(new Date(student.joinedAt))}
        />
      ))}
    </ul>
  );
}

function StudentRow({
  classroomId,
  student,
  joinedAt,
}: {
  classroomId: string;
  student: ClassroomStudentDto;
  joinedAt: string;
}) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const reset = useResetStudentPin<unknown>({ mutation: { onSuccess: () => setConfirming(false) } });

  return (
    <li className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-texto">{student.nickname}</p>
          <p className="text-sm text-texto-secundario">{t('classroom.joinedAt', { date: joinedAt })}</p>
        </div>
        {!confirming && (
          <Button variant="ghost" onClick={() => setConfirming(true)} className="min-h-10 px-3 text-base">
            {t('classroom.resetPin')}
          </Button>
        )}
      </div>

      {confirming && (
        <div className="flex flex-col gap-3 rounded-xl bg-superficie p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base text-texto">{t('classroom.resetPinConfirm', { nickname: student.nickname })}</p>
          <div className="flex gap-2">
            <Button
              onClick={() => reset.mutate({ classroomId, studentId: student.studentId })}
              loading={reset.isPending}
              className="min-h-10 px-4 text-base"
            >
              {t('classroom.confirm')}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} className="min-h-10 px-3 text-base">
              {t('classroom.cancel')}
            </Button>
          </div>
        </div>
      )}

      {reset.isError && <Alert>{t(errorMessageKey(reset.error))}</Alert>}
      {reset.data && (
        <div role="status" className="rounded-xl border border-acerto bg-acerto-fundo p-3">
          <p className="text-lg font-bold text-texto">
            {t('classroom.newPin', { nickname: student.nickname, pin: reset.data.pin })}
          </p>
          <p className="text-sm text-texto-secundario">{t('classroom.newPinHelp')}</p>
        </div>
      )}
    </li>
  );
}
