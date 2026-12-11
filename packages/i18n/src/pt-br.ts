/**
 * Brazilian Portuguese texts. Every user interface text comes from here.
 * Note names and chord symbols are not here: they come from @clube/theory.
 */
export const ptBR = {
  app: {
    name: 'Clube da Harmonia',
  },
  common: {
    back: 'Voltar',
    logout: 'Sair',
    loading: 'Carregando…',
  },
  home: {
    tagline: 'Teoria musical e harmonia em jogos, entre uma aula e outra.',
    studentButton: 'Sou aluno',
    teacherButton: 'Sou professor',
    footer: 'Para escolas de música e professores.',
  },
  fields: {
    name: 'Seu nome',
    email: 'E-mail',
    password: 'Senha',
    passwordHint: 'Pelo menos 8 caracteres.',
    inviteCode: 'Código da turma',
    inviteCodeHint: 'Peça ao seu professor.',
    nickname: 'Apelido',
    nicknameHint: 'Como o professor vai ver você na turma.',
    pin: 'PIN',
    pinNewHint: 'Escolha 4 números e guarde: você vai usar para entrar de novo.',
    pinHint: 'Os 4 números que você escolheu.',
  },
  teacherLogin: {
    title: 'Entrar como professor',
    submit: 'Entrar',
    noAccount: 'Ainda não tem conta?',
    register: 'Criar conta',
  },
  teacherRegister: {
    title: 'Criar conta de professor',
    submit: 'Criar conta',
    hasAccount: 'Já tem conta?',
    login: 'Entrar',
  },
  studentAccess: {
    title: 'Entrar na turma',
    firstTime: 'Primeira vez',
    returning: 'Já entrei antes',
    submitJoin: 'Entrar na turma',
    submitLogin: 'Entrar',
    forgotPin: 'Esqueceu o PIN? Peça ao professor um novo.',
  },
  teacherHome: {
    greeting: 'Olá, {{name}}!',
    classrooms: 'Suas turmas',
    noClassrooms: 'Você ainda não tem turmas. Crie a primeira e passe o código para os alunos.',
    inviteCode: 'Código: {{code}}',
    newClassroom: 'Nova turma',
  },
  createSchool: {
    title: 'Primeiro, sua escola',
    description: 'As turmas ficam dentro de uma escola. Se você dá aula particular, use o seu nome.',
    name: 'Nome da escola',
    submit: 'Criar escola',
  },
  createClassroom: {
    title: 'Nova turma',
    school: 'Escola',
    name: 'Nome da turma',
    nameHint: 'Por exemplo: Teoria 1 · terça 18h.',
    maxAccidentals: 'Tons liberados',
    maxAccidentalsHint: 'Os jogos só usam tons com até este número de sustenidos ou bemóis.',
    maxAccidentalsOption_zero: 'Só Dó maior (sem acidentes)',
    maxAccidentalsOption_one: 'Até {{count}} acidente',
    maxAccidentalsOption_other: 'Até {{count}} acidentes',
    submit: 'Criar turma',
  },
  classroom: {
    back: 'Suas turmas',
    inviteTitle: 'Código da turma',
    inviteHelp: 'Os alunos entram em "Sou aluno", com este código, um apelido e um PIN de 4 números.',
    copy: 'Copiar código',
    copied: 'Copiado!',
    students: 'Alunos',
    studentsCount_zero: 'Nenhum aluno ainda',
    studentsCount_one: '{{count}} aluno',
    studentsCount_other: '{{count}} alunos',
    noStudents: 'Quando os alunos entrarem com o código, eles aparecem aqui.',
    joinedAt: 'Entrou em {{date}}',
    resetPin: 'Novo PIN',
    resetPinConfirm: 'Gerar um novo PIN para {{nickname}}? O PIN antigo deixa de valer.',
    confirm: 'Gerar',
    cancel: 'Cancelar',
    newPin: 'Novo PIN de {{nickname}}: {{pin}}',
    newPinHelp: 'Anote e entregue ao aluno. Ele não aparece de novo.',
    notFound: 'Turma não encontrada.',
  },
  studentHome: {
    greeting: 'Olá, {{nickname}}!',
    classrooms: 'Suas turmas',
  },
  errors: {
    generic: 'Algo deu errado. Tente de novo em instantes.',
    network: 'Não foi possível falar com o servidor. Verifique a internet.',
    invalidData: 'Confira os dados preenchidos.',
    teacherCredentials: 'E-mail ou senha incorretos.',
    emailTaken: 'Já existe uma conta com este e-mail.',
    studentCredentials: 'Código da turma, apelido ou PIN incorretos.',
    inviteCodeNotFound: 'Não encontramos uma turma com este código.',
    nicknameTaken: 'Este apelido já está em uso na turma. Escolha outro.',
    locked: 'Muitas tentativas erradas. Espere 15 minutos ou peça ao professor um novo PIN.',
  },
} as const;

/** Shape every translation must follow: the same keys as pt-BR, with any text. */
type Shape<T> = { readonly [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Translation = Shape<typeof ptBR>;
