import type { TFunction } from 'i18next';

/** What the start screen says about the days of this week. */
export interface WeekText {
  days: boolean[];
  /** Days played this week. */
  played: number;
  /** "3 dias nesta semana", or "Sua semana começa aqui." (never "0 dias"). */
  count: string;
  /** For screen readers: only the days played ("3 dias nesta semana: segunda, quarta e sexta"). */
  label: string;
  initials: string[];
}

/**
 * The words of the student's week, Monday first, or null when the API did not send the 7 days
 * (an older API): then the screen leaves the week out instead of showing a wrong number.
 * A day without a round is never named: nothing sounds like a charge.
 */
export function weekText(t: TFunction, days: unknown): WeekText | null {
  if (!Array.isArray(days) || days.length !== 7 || !days.every((d) => typeof d === 'boolean')) return null;
  const week = days as boolean[];
  const names: readonly string[] = t('modes.week.names', { returnObjects: true });
  const initials = [...(t('modes.week.initials', { returnObjects: true }) as readonly string[])];
  const played = week.filter(Boolean).length;
  if (played === 0) {
    const empty = t('modes.week.empty');
    return { days: week, played, count: empty, label: empty, initials };
  }
  const count = t('modes.week.count', { count: played });
  const list = new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(names.filter((_, i) => week[i]));
  return { days: week, played, count, label: t('modes.week.label', { summary: count, days: list }), initials };
}
