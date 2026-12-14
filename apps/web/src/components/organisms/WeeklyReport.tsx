import { Trans, useTranslation } from 'react-i18next';
import type { WeeklyReportDto } from '../../api/generated';
import { lastPlayedText, reportNoteLabel, weekLabel } from '../../game-text/report-text';
import { Card } from '../atoms';
import { DayDots, ErrorBar, StatCard } from '../molecules';

/**
 * "Esta semana" in a classroom: who studied, the average time, where the class gets stuck
 * and one row per student. Everything is computed by the API; this only shows it.
 */
export function WeeklyReport({ report, inviteCode }: { report: WeeklyReportDto; inviteCode: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  return (
    <section aria-labelledby="this-week" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="this-week" className="text-2xl leading-[30px] font-bold text-texto">
          {t('report.thisWeek')}
        </h2>
        <span className="text-sm font-semibold text-texto-secundario">
          {weekLabel(t, locale, report.weekStart, report.weekEnd)}
        </span>
      </div>

      {!report.hasAnyAnswer ? (
        <Card>
          <p className="text-lg leading-7 text-texto">
            <Trans
              i18nKey="report.empty"
              values={{ code: inviteCode }}
              components={{ code: <strong className="font-extrabold tracking-[0.08em]" /> }}
            />
          </p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              label={t('report.studied')}
              value={String(report.studiedCount)}
              unit={t('report.studiedValue', { total: report.enrolledCount })}
            />
            <StatCard
              label={t('report.averageTime')}
              value={report.averageMinutes === null ? t('report.noValue') : String(report.averageMinutes)}
              unit={report.averageMinutes === null ? undefined : t('report.minutesValue')}
            />
          </div>

          <Card className="flex flex-col gap-3">
            <h3 className="text-2xl leading-[30px] font-bold text-texto">{t('report.hardest')}</h3>
            {report.hardestNotes.length === 0 ? (
              <p className="text-base text-texto-secundario">{t('report.hardestTooFew')}</p>
            ) : (
              report.hardestNotes.map((n) => (
                <ErrorBar
                  key={`${n.note.letter}${n.note.octave}`}
                  label={reportNoteLabel(t, n.note)}
                  percent={n.errorPercent}
                  text={t('report.errorRate', { percent: n.errorPercent })}
                />
              ))
            )}
          </Card>

          <StudentWeekTable report={report} />
        </>
      )}
    </section>
  );
}

/** One row per student; it scrolls sideways inside its box on a phone. */
function StudentWeekTable({ report }: { report: WeeklyReportDto }) {
  const { t, i18n } = useTranslation();
  const head = 'px-4 py-3 text-left text-sm leading-5 font-semibold text-texto-secundario';
  const cell = 'h-14 px-4 text-base leading-6 text-texto';
  return (
    <div className="overflow-hidden rounded-2xl border border-borda bg-superficie-elevada">
      <h3 className="border-b border-borda px-6 py-5 text-2xl leading-[30px] font-bold text-texto">
        {t('report.students')}
      </h3>
      {/* the table scrolls inside this box, never the page; focusable so the keyboard can scroll it */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('report.students')}>
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr>
              {/* the nickname stays in view while the table scrolls sideways */}
              <th scope="col" className={`${head} sticky left-0 bg-superficie-elevada pl-6`}>
                {t('report.columnNickname')}
              </th>
              <th scope="col" className={head}>
                {t('report.columnDays')}
              </th>
              <th scope="col" className={head}>
                {t('report.columnRounds')}
              </th>
              <th scope="col" className={head}>
                {t('report.columnCorrect')}
              </th>
              <th scope="col" className={head}>
                {t('report.columnWeakest')}
              </th>
              <th scope="col" className={`${head} pr-6`}>
                {t('report.columnLast')}
              </th>
            </tr>
          </thead>
          <tbody>
            {report.students.map((s) => {
              const played = s.daysPlayed.filter(Boolean).length;
              return (
                <tr key={s.studentId} className="border-t border-borda">
                  <th scope="row" className={`${cell} sticky left-0 bg-superficie-elevada pl-6 text-left font-bold`}>
                    {s.nickname}
                  </th>
                  <td className={cell}>
                    <DayDots
                      days={s.daysPlayed}
                      label={t('report.daysLabel', { count: played })}
                      count={t('report.days', { count: played })}
                    />
                  </td>
                  <td className={cell}>{s.completedRounds}</td>
                  <td className={`${cell} font-semibold`}>
                    {s.correctPercent === null
                      ? t('report.noValue')
                      : t('report.percent', { percent: s.correctPercent })}
                  </td>
                  <td className={`${cell} whitespace-nowrap text-texto-secundario`}>
                    {s.weakestNote ? reportNoteLabel(t, s.weakestNote) : t('report.noValue')}
                  </td>
                  <td className={`${cell} pr-6 whitespace-nowrap`}>
                    {lastPlayedText(t, i18n.language, s.lastPlayedOn, s.lastPlayedDaysAgo)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
