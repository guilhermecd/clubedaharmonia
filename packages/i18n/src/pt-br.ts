/**
 * Brazilian Portuguese texts. Every user interface text comes from here.
 * Note names and chord symbols are not here: they come from @clube/theory.
 */
export const ptBR = {
  app: {
    name: 'Clube da Harmonia',
  },
  home: {
    tagline: 'Teoria musical e harmonia em jogos, entre uma aula e outra.',
    studentButton: 'Sou aluno',
    teacherButton: 'Sou professor',
    footer: 'Para escolas de música e professores.',
  },
} as const;

/** Shape every translation must follow: the same keys as pt-BR, with any text. */
type Shape<T> = { readonly [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Translation = Shape<typeof ptBR>;
