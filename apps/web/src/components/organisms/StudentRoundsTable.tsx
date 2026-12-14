import { useTranslation } from 'react-i18next';
import type { StudentRoundDto } from '../../api/generated';
import { Card, Heading, Pill, type PillTone } from '../atoms';

const RESULT_TONE: Record<string, PillTone> = { passed: 'done', repeat: 'partial', practice: 'neutral' };

/** "Últimas rodadas" of one student: when, which part, how many right, and the result. */
export function StudentRoundsTable({ rounds }: { rounds: StudentRoundDto[] }) {
  const { t } = useTranslation();
  const tr = t as unknown as (key: string, o?: Record<string, unknown>) => string;
  const head = 'px-4 py-3 text-left text-sm leading-5 font-semibold text-texto-secundario';
  const cell = 'h-12 px-4 text-sm leading-5 text-texto';
  const when = (at: string) =>
    new Date(at).toLocaleString('pt-BR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    });
  return (
    <Card padding="none">
      <Heading level={2} size="section" className="border-b border-borda px-6 py-5">
        {t('teaching.student.rounds')}
      </Heading>
      {rounds.length === 0 ? (
        <p className="px-6 py-5 text-base text-texto-secundario">{t('teaching.student.noRounds')}</p>
      ) : (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('teaching.student.rounds')}>
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr>
                <th scope="col" className={`${head} pl-6`}>
                  {t('teaching.student.columnWhen')}
                </th>
                <th scope="col" className={head}>
                  {t('teaching.student.columnPart')}
                </th>
                <th scope="col" className={head}>
                  {t('teaching.student.columnCorrect')}
                </th>
                <th scope="col" className={`${head} pr-6`}>
                  {t('teaching.student.columnResult')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rounds.map((r, i) => (
                // rounds of the list never reorder
                <tr key={`${r.at}-${i}`} className="border-t border-borda">
                  <td className={`${cell} pl-6 whitespace-nowrap`}>{when(String(r.at))}</td>
                  <td className={`${cell} whitespace-nowrap`}>
                    {tr(`teaching.student.modes.${r.mode}`, {
                      part: r.substage ?? '',
                      level: r.level ?? 1,
                      stage: r.stage ?? '',
                    })}
                  </td>
                  <td className={`${cell} font-semibold`}>
                    {t('teaching.student.correct', { correct: r.correct, total: r.total })}
                  </td>
                  <td className={`${cell} pr-6`}>
                    <Pill tone={RESULT_TONE[r.result] ?? 'neutral'}>{tr(`teaching.student.${r.result}`)}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
