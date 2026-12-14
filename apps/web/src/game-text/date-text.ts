/** "13 de dezembro" from "2026-12-13" (a São Paulo day as the API sends it). */
export function dayMonth(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

/** "segunda-feira, 14 de dezembro". */
export function weekdayDayMonth(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** "1:42" from 102 seconds. */
export function minutesSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
