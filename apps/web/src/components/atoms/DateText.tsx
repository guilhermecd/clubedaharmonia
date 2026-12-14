import { useTranslation } from 'react-i18next';

/** A date as dd/mm/aaaa (in São Paulo), with digits of the same width so a column lines up. */
export function DateText({ date }: { date: string }) {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(i18n.language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
  return (
    <time dateTime={date} className="whitespace-nowrap tabular-nums">
      {format.format(new Date(date))}
    </time>
  );
}
