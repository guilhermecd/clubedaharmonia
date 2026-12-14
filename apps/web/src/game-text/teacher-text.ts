import type { TFunction } from 'i18next';

/** "Prof. Ana". A name that already starts with the title ("Profa. Ana", "Professor Beto") stays as it is. */
export function teacherWithTitle(t: TFunction, name: string): string {
  const trimmed = name.trim();
  return /^prof(a|essora?)?\b/i.test(trimmed) ? trimmed : t('teaching.teacherTitle', { name: trimmed });
}
