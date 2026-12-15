import { useTranslation } from 'react-i18next';
import type { ClassroomListItemDto } from '../../api/generated';
import { classroomPath } from '../../pages/teacher-paths';
import { ButtonLink, DateText, Pill } from '../atoms';
import { CopyIconButton } from '../molecules';
import type { Column } from './DataTable';
import { SearchableTable } from './SearchableTable';

/** "2026-12-20" → "20/12" */
const dayAndMonth = (date: string) => date.slice(5).split('-').reverse().join('/');

/** "T2 até 20/12", "T2 venceu em 10/12" (for 7 days, as on the class page) or "Sem tarefa". */
function CurrentTask({ task }: { task: ClassroomListItemDto['currentAssignment'] }) {
  const { t } = useTranslation();
  if (!task) return <span className="whitespace-nowrap text-texto-secundario">{t('classrooms.noTask')}</span>;
  const values = { stage: task.stage, date: dayAndMonth(task.dueDate) };
  if (task.overdue) {
    return (
      <Pill tone="overdue" className="text-base!">
        {t('classrooms.taskOverdue', values)}
      </Pill>
    );
  }
  return <span className="whitespace-nowrap">{t('classrooms.task', values)}</span>;
}

/** The teacher's classrooms: search by name or invite code, and a table, newest first. */
export function ClassroomsTable({ classrooms }: { classrooms: readonly ClassroomListItemDto[] }) {
  const { t } = useTranslation();

  const columns: Column<ClassroomListItemDto>[] = [
    {
      id: 'name',
      header: t('classrooms.columnName'),
      cell: (c) => c.name,
      sortValue: (c) => c.name,
      primary: true,
    },
    {
      id: 'students',
      header: t('classrooms.columnStudents'),
      cell: (c) => c.studentCount ?? 0,
      sortValue: (c) => c.studentCount ?? 0,
      align: 'right',
    },
    {
      id: 'inviteCode',
      header: t('classrooms.columnCode'),
      cell: (c) => (
        <span className="inline-flex items-center gap-2">
          <span className="font-mono tracking-widest">{c.inviteCode}</span>
          <CopyIconButton
            text={c.inviteCode}
            label={t('classrooms.copyCode', { code: c.inviteCode })}
            copiedLabel={t('classrooms.copied')}
          />
        </span>
      ),
    },
    {
      id: 'task',
      header: t('classrooms.columnTask'),
      cell: (c) => <CurrentTask task={c.currentAssignment} />,
    },
    {
      id: 'createdAt',
      header: t('classrooms.columnCreated'),
      cell: (c) => <DateText date={c.createdAt} />,
      sortValue: (c) => new Date(c.createdAt),
    },
    {
      id: 'open',
      header: t('classrooms.columnAction'),
      hideHeader: true,
      // the name and the whole row already open the class
      hideOnMobile: true,
      hideOnMedium: true,
      align: 'right',
      cell: (c) => (
        <ButtonLink to={classroomPath(c.id)} aria-label={t('classrooms.openLabel', { name: c.name })}>
          {t('classrooms.open')}
        </ButtonLink>
      ),
    },
  ];

  return (
    <SearchableTable
      rows={classrooms}
      columns={columns}
      getRowId={(c) => c.id}
      defaultSort={{ by: 'createdAt', dir: 'desc' }}
      rowHref={(c) => classroomPath(c.id)}
      caption={t('classrooms.title')}
      searchIn={(c) => [c.name, c.inviteCode]}
      search={{
        label: t('classrooms.search'),
        placeholder: t('classrooms.searchPlaceholder'),
        count: (count) => t('classrooms.count', { count }),
        notFound: t('classrooms.notFound'),
      }}
    />
  );
}
