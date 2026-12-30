/**
 * T12 · what the card of each level solves (`docs/trilha/T12-triades-e-cifras/CARTOES-E-OBJETIVOS-ALUNO.md`):
 * never a question of the same level. Only the example leaves, not its root nor its quality.
 */
import { parseNote, type Triad, TRIAD_CATALOG, type TriadQuality } from '@clube/theory';
import { type Pool, without } from './triads';

const t = (root: string, ...qualities: TriadQuality[]): Triad[] =>
  qualities.map((quality) => ({ root: parseNote(root), quality }));

/** The triads solved on each card. */
export const T12_SOLVED: Readonly<Record<string, readonly Triad[]>> = {
  'T12.1.N1': t('D', 'minor'),
  'T12.1.N2': t('E', 'minor'),
  'T12.3.N1': t('G', 'major', 'minor'),
  'T12.3.N2': t('F', 'major'),
  'T12.4.N1': t('A', 'major', 'minor'),
  'T12.4.N2': t('G', 'minor'),
  'T12.5.N1': t('A', 'dim', 'minor'),
  'T12.5.N2': t('E', 'dim'),
  'T12.6.N1': t('G', 'aug', 'major'),
  'T12.6.N2': t('D', 'aug'),
  'T12.7.N2': t('F', 'major', 'minor'),
  'T12.7.N4': t('D', 'aug'),
  'T12.8.N1': t('C', 'major'),
  'T12.8.N2': t('F', 'major'),
  'T12.8.N3': t('G', 'major'),
  'T12.9.N2': t('F', 'minor'),
  'T12.9.N3': t('E', 'minor'),
  'T12.10.N2': [...t('G', 'major'), ...t('E', 'minor')],
  'T12.11.N1': t('F', 'major'),
};

/** The triads a level may ask about. */
export const poolOf = (level: string): Pool => without(TRIAD_CATALOG, T12_SOLVED[level] ?? []);

/** The symbols of other materials solved on the card of T12.7.N3: Gmin, Gaug and G°. */
export const T12_SOLVED_SYMBOLS: Readonly<Record<string, readonly string[]>> = {
  'T12.7.N3': ['G:min', 'G:aug', 'G:degree'],
};
