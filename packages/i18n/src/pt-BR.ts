// Textos em português do Brasil. Todo texto de interface vem daqui.
// Nomes de notas e cifras não ficam aqui: vêm de @clube/teoria.
export const ptBR = {
  app: {
    nome: 'Clube da Harmonia',
  },
  inicio: {
    chamada: 'Teoria musical e harmonia em jogos, entre uma aula e outra.',
    souAluno: 'Sou aluno',
    souProfessor: 'Sou professor',
    rodape: 'Para escolas de música e professores.',
  },
} as const;

/** Formato que toda tradução precisa seguir: as mesmas chaves do pt-BR, com textos livres. */
type Formato<T> = { readonly [K in keyof T]: T[K] extends string ? string : Formato<T[K]> };
export type Traducao = Formato<typeof ptBR>;
