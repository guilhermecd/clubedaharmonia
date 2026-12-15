import { useTranslation } from 'react-i18next';

/**
 * A date as dd/mm/aaaa (in São Paulo), with digits of the same width so a column lines up; with
 * `time`, also the hour. Takes an instant or a calendar day ("2026-12-20").
 */
export function DateText({ date, time = false }: { date: string; time?: boolean }) {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(i18n.language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(time ? ({ hour: '2-digit', minute: '2-digit' } as const) : {}),
    timeZone: 'America/Sao_Paulo',
  });
  return (
    <time dateTime={date} className="whitespace-nowrap tabular-nums">
      {format.format(new Date(date.length === 10 ? `${date}T12:00:00Z` : date)).replace(',', '')}
    </time>
  );
}
