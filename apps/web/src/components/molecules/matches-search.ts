/** No accents, no capitals: "João" and "JOAO" become "joao". */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Does a text contain what was searched? Accents and capitals do not matter; an empty search finds everything. */
export function matchesSearch(text: string, search: string): boolean {
  return fold(text).includes(fold(search.trim()));
}
