import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClassroomStudentDto } from '../../api/generated';
import { classroomPath } from '../../pages/teacher-paths';
import { Button, DateText } from '../atoms';
import type { Column } from './DataTable';
import { NewPinDialog } from './NewPinDialog';
import { SearchableTable } from './SearchableTable';

/** Students of a classroom: each leads to their report, and can get a new PIN. */
export function StudentsTable({
  classroomId,
  students,
}: {
  classroomId: string;
  students: readonly ClassroomStudentDto[];
}) {
  const { t } = useTranslation();
  const [pinFor, setPinFor] = useState<ClassroomStudentDto>();
  const close = useCallback(() => setPinFor(undefined), []);

  if (students.length === 0) return <p className="max-w-prose text-texto-secundario">{t('classroom.noStudents')}</p>;

  const columns: Column<ClassroomStudentDto>[] = [
    {
      id: 'nickname',
      header: t('classroom.columnNickname'),
      cell: (s) => s.nickname,
      sortValue: (s) => s.nickname,
      primary: true,
    },
    {
      id: 'joinedAt',
      header: t('classroom.columnJoined'),
      cell: (s) => <DateText date={s.joinedAt} />,
      sortValue: (s) => new Date(s.joinedAt),
    },
    {
      id: 'lastActivity',
      header: t('classroom.columnLastActivity'),
      cell: (s) =>
        s.lastActivityAt ? (
          <DateText date={s.lastActivityAt} />
        ) : (
          <span className="text-texto-secundario">{t('report.never')}</span>
        ),
      // who has not played comes after everyone
      sortValue: (s) => new Date(s.lastActivityAt ?? 0),
    },
    {
      id: 'pin',
      header: t('classroom.columnAction'),
      hideHeader: true,
      align: 'right',
      cell: (s) => (
        <Button
          variant="secondary"
          onClick={() => setPinFor(s)}
          aria-label={t('classroom.resetPinLabel', { nickname: s.nickname })}
          className="px-4! text-base! whitespace-nowrap"
        >
          {t('classroom.resetPin')}
        </Button>
      ),
    },
  ];

  return (
    <>
      <SearchableTable
        rows={students}
        columns={columns}
        getRowId={(s) => s.studentId}
        defaultSort={{ by: 'joinedAt', dir: 'desc' }}
        rowHref={(s) => `${classroomPath(classroomId)}/students/${s.studentId}`}
        caption={t('classroom.students')}
        searchIn={(s) => [s.nickname]}
        search={{
          label: t('classroom.search'),
          placeholder: t('classroom.searchPlaceholder'),
          count: (count) => t('classroom.studentsFound', { count }),
          notFound: t('classroom.studentNotFound'),
        }}
      />
      {pinFor && <NewPinDialog classroomId={classroomId} student={pinFor} onClose={close} />}
    </>
  );
}
