/**
 * User interface texts, by language.
 *
 * @packageDocumentation
 */
import { ptBR, type Translation } from './pt-br';

export { ptBR, type Translation };

export const defaultLanguage = 'pt-BR';

/** Resources in i18next format: one "translation" namespace per language. */
export const resources = {
  'pt-BR': { translation: ptBR },
} as const satisfies Record<string, { translation: Translation }>;
