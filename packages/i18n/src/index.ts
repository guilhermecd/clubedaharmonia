import { ptBR, type Traducao } from './pt-BR';

export { ptBR, type Traducao };

export const idiomaPadrao = 'pt-BR';

/** Recursos no formato do i18next: um namespace "translation" por idioma. */
export const recursos = {
  'pt-BR': { translation: ptBR },
} as const satisfies Record<string, { translation: Traducao }>;
