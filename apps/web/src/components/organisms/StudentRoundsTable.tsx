import { useTranslation } from 'react-i18next';
import type { StudentRoundDto } from '../../api/generated';
import { Card, DateText, Heading, Pill, type PillTone } from '../atoms';
import type { Column } from './DataTable';
import { SearchableTable } from './SearchableTable';

const RESULT_TONE: Record<string, PillTone> = { passed: 'done', repeat: 'partial', practice: 'neutral' };

/** "Últimas rodadas" of one student: which part, when, how many right, and the result. */
export function StudentRoundsTable({ rounds }: { rounds: readonly StudentRoundDto[] }) {
  const { t } = useTranslation();
  const tr = t as unknown as (key: string, o?: Record<string, unknown>) => string;
  // a Treino livre of one part says the part
  const mode = (r: StudentRoundDto) => (r.mode === 'free_practice' && r.substage ? 'free_practice_part' : r.mode);
  const part = (r: StudentRoundDto) =>
    tr(`teaching.student.modes.${mode(r)}`, { part: r.substage ?? '', level: r.level ?? 1, stage: r.stage ?? '' });
  const result = (r: StudentRoundDto) => tr(`teaching.student.${r.result}`);

  const columns: Column<StudentRoundDto>[] = [
    { id: 'part', header: t('teaching.student.columnPart'), cell: part, sortValue: part, primary: true },
    {
      id: 'at',
      header: t('teaching.student.columnWhen'),
      cell: (r) => <DateText date={r.at} time />,
      sortValue: (r) => new Date(r.at),
    },
    {
      id: 'correct',
      header: t('teaching.student.columnCorrect'),
      cell: (r) => t('teaching.student.correct', { correct: r.correct, total: r.total }),
      sortValue: (r) => r.correct / Math.max(1, r.total),
      align: 'right',
    },
    {
      id: 'result',
      header: t('teaching.student.columnResult'),
      cell: (r) => (
        <Pill tone={RESULT_TONE[r.result] ?? 'neutral'} className="text-base!">
          {result(r)}
        </Pill>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <Heading level={2} size="section">
        {t('teaching.student.rounds')}
      </Heading>
      {rounds.length === 0 ? (
        <Card>
          <p className="text-base text-texto-secundario">{t('teaching.student.noRounds')}</p>
        </Card>
      ) : (
        <SearchableTable
          rows={rounds}
          columns={columns}
          // one student finishes one round at a time
          getRowId={(r) => r.at}
          defaultSort={{ by: 'at', dir: 'desc' }}
          caption={t('teaching.student.rounds')}
          searchIn={(r) => [part(r), result(r)]}
          search={{
            label: t('teaching.student.searchRounds'),
            placeholder: t('teaching.student.searchRoundsPlaceholder'),
            count: (count) => t('teaching.student.roundsCount', { count }),
            notFound: t('teaching.student.roundNotFound'),
          }}
        />
      )}
    </section>
  );
}
