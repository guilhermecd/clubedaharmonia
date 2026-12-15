import { useTranslation } from 'react-i18next';
import type { AssignmentListItemDto } from '../../api/generated';
import { stageTitle, substageTitle } from '../../game-text/trail-text';
import { DateText, Pill } from '../atoms';
import type { Column } from './DataTable';
import { SearchableTable } from './SearchableTable';

/** Every task given to a class, newest first: until when, for whom, and how many finished. */
export function AssignmentsTable({ assignments }: { assignments: readonly AssignmentListItemDto[] }) {
  const { t } = useTranslation();
  const title = (a: AssignmentListItemDto) => `${a.stage} · ${stageTitle(t, a.stage)}`;

  const columns: Column<AssignmentListItemDto>[] = [
    { id: 'stage', header: t('teaching.tasks.columnTask'), cell: title, sortValue: title, primary: true },
    {
      id: 'parts',
      header: t('teaching.tasks.columnParts'),
      cell: (a) => a.substages.length,
      sortValue: (a) => a.substages.length,
      align: 'right',
      hideOnMedium: true,
    },
    {
      id: 'who',
      header: t('teaching.tasks.columnWho'),
      cell: (a) => (a.allStudents ? t('teaching.tasks.everyone') : t('teaching.tasks.some', { count: a.studentCount })),
      hideOnMedium: true,
    },
    {
      id: 'done',
      header: t('teaching.tasks.columnDone'),
      cell: (a) => t('teaching.tasks.done', { done: a.doneCount, total: a.studentCount }),
      sortValue: (a) => (a.studentCount === 0 ? 0 : a.doneCount / a.studentCount),
      align: 'right',
    },
    {
      id: 'status',
      header: t('teaching.tasks.columnStatus'),
      cell: (a) => <Status assignment={a} />,
    },
    {
      id: 'dueDate',
      header: t('teaching.tasks.columnDue'),
      cell: (a) => <DateText date={a.dueDate} />,
      sortValue: (a) => new Date(a.dueDate),
    },
    {
      id: 'createdAt',
      header: t('teaching.tasks.columnCreated'),
      cell: (a) => <DateText date={a.createdAt} />,
      sortValue: (a) => new Date(a.createdAt),
    },
  ];

  return (
    <SearchableTable
      rows={assignments}
      columns={columns}
      getRowId={(a) => a.id}
      defaultSort={{ by: 'createdAt', dir: 'desc' }}
      caption={t('teaching.tasks.title')}
      searchIn={(a) => [title(a), ...a.substages.map((s) => `${s} ${substageTitle(t, s)}`)]}
      search={{
        label: t('teaching.tasks.search'),
        placeholder: t('teaching.tasks.searchPlaceholder'),
        count: (count) => t('teaching.tasks.count', { count }),
        notFound: t('teaching.tasks.notFound'),
      }}
    />
  );
}

function Status({ assignment: a }: { assignment: AssignmentListItemDto }) {
  const { t } = useTranslation();
  if (a.studentCount > 0 && a.doneCount === a.studentCount) {
    return (
      <Pill tone="done" className="text-base!">
        {t('teaching.tasks.allDone')}
      </Pill>
    );
  }
  return (
    <Pill tone={a.overdue ? 'partial' : 'neutral'} className="text-base!">
      {t(a.overdue ? 'teaching.tasks.overdue' : 'teaching.tasks.onTime')}
    </Pill>
  );
}
