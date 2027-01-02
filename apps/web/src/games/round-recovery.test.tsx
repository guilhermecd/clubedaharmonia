import { type TrailAnswer, type TrailQuestion, drawTrailRound, gradeAnswer, publicQuestion } from '@clube/games';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { pendingAnswers } from '../hooks/pending-answers';
import { RESUMABLE, fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
const sounds = vi.hoisted(() => ({
  isSoundOn: vi.fn(() => true),
  soundLength: vi.fn(() => 0),
  playSound: vi.fn(async (_sound: unknown, _onEvent?: (event: number) => void) => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(),
  holdSounds: vi.fn(),
}));
vi.mock('../audio/sounds', () => sounds);
vi.mock('../components/molecules/staff-drawing', async (original) => ({
  ...(await original<object>()),
  drawStaff: vi.fn(async () => {}),
}));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const SESSION = '44444444-4444-4444-8444-444444444444';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;
const STATE = `GET /games/sessions/${SESSION}`;

/** A round of a part whose question at `at` is of the kind asked (the 2.0 mixes kinds in any order). */
function roundOf(substage: string, level: number, at: number, fits: (q: TrailQuestion) => boolean) {
  for (let seed = 1; seed < 3000; seed++) {
    const questions = drawTrailRound(substage, level, seed);
    if (fits(questions[at]!)) return questions;
  }
  throw new Error(`${substage} level ${level} draws no such question at ${at}`);
}

/** The round as the API keeps it: its questions without answers and the first `answered` answers. */
function kept(questions: readonly TrailQuestion[], substage: string, answered: number, status = 'open') {
  return {
    sessionId: SESSION,
    flow: 'trail',
    status,
    level: 1,
    questions: questions.map((q) => ({ substage, question: publicQuestion(q) })),
    answers: Array.from({ length: answered }, (_, position) => ({
      position,
      answer: { optionIndex: 0 },
      grade: { isCorrect: true, result: 'correct', finished: false, correctCount: position + 1 },
    })),
  };
}

/** The API grading with the shared rules, like the real one. */
const grading = (questions: readonly TrailQuestion[]) => (body: unknown) => {
  const { position, timeMs: _time, ...answer } = body as { position: number; timeMs: number } & TrailAnswer;
  const grade = gradeAnswer(questions[position]!, answer as TrailAnswer);
  return [200, { isCorrect: grade.result === 'correct', ...grade, finished: position === 9, correctCount: 0 }] as [
    number,
    unknown,
  ];
};

const sentAnswers = (fetch: ReturnType<typeof fakeApiRoutes>) =>
  fetch.mock.calls
    .filter(([url]) => String(url).endsWith('/answers'))
    .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>);

const opened = (fetch: ReturnType<typeof fakeApiRoutes>, path: string) =>
  fetch.mock.calls.some(
    ([url, init]) => String(url).endsWith(path) && (init as RequestInit | undefined)?.method === 'POST',
  );

describe('an interrupted round is taken up again (Fase 7.1)', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });
  afterEach(() => vi.unstubAllGlobals());

  const PAIRS = (q: TrailQuestion) => q.kind === 'pairs';

  it('page reloaded after 6 of 10: "Continuar rodada" goes on from the 7th, nothing drawn anew', async () => {
    const questions = roundOf('T4.5', 1, 6, PAIRS);
    const fetch = fakeApiRoutes({ [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 6) }] });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    expect(await screen.findByRole('heading', { name: 'Você tem uma rodada em andamento' })).toBeInTheDocument();
    expect(screen.getByText('Você já respondeu 6 de 10 perguntas.')).toBeInTheDocument();
    expect(screen.getByText('Se começar uma nova, as respostas desta rodada não contam.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuar rodada' }));
    expect(await screen.findByText('7/10')).toBeInTheDocument();
    // the six answers recorded are on the bar
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(opened(fetch, '/trail/rounds')).toBe(false);
  });

  it('"Começar nova rodada" leaves the old one and opens a new round', async () => {
    const questions = roundOf('T4.5', 1, 0, PAIRS);
    const fetch = fakeApiRoutes({
      [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 3) }],
      'POST /trail/rounds': [
        200,
        {
          sessionId: SESSION,
          stage: 'T4',
          substage: 'T4.5',
          game: 'pairs',
          level: 1,
          levels: 2,
          questions: questions.map(publicQuestion),
        },
      ],
    });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    await user.click(await screen.findByRole('button', { name: 'Começar nova rodada' }));
    expect(await screen.findByText('1/10')).toBeInTheDocument();
    expect(opened(fetch, '/trail/rounds')).toBe(true);
  });

  it('a constructive answer not confirmed (the page closed on the way) goes on its own when the round is taken up', async () => {
    const questions = roundOf('T4.5', 1, 6, PAIRS);
    const q = questions[6] as Extract<TrailQuestion, { kind: 'pairs' }>;
    const fetch = fakeApiRoutes({
      [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 6) }],
      [ANSWERS]: grading(questions),
    });
    pendingAnswers.save(SESSION, { position: 6, answer: { pairs: [...q.matches] }, timeMs: 3200 });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    await user.click(await screen.findByRole('button', { name: 'Continuar rodada' }));
    expect(await screen.findByRole('status')).toHaveAttribute('data-result', 'correct');
    expect(sentAnswers(fetch)).toEqual([{ position: 6, pairs: [...q.matches], timeMs: 3200 }]);
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });

  it('no connection: the answer is never said to be saved, waits on the device and goes when the connection is back', async () => {
    const questions = roundOf('T4.5', 1, 6, PAIRS);
    const q = questions[6] as Extract<TrailQuestion, { kind: 'pairs' }>;
    const api = fakeApiRoutes({
      [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 6) }],
      [ANSWERS]: grading(questions),
    });
    let offline = true;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (offline && url.endsWith('/answers')) throw new TypeError('Failed to fetch');
      return api(url, init);
    });
    pendingAnswers.save(SESSION, { position: 6, answer: { pairs: [...q.matches] }, timeMs: 900 });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    await user.click(await screen.findByRole('button', { name: 'Continuar rodada' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Sem conexão. Esta resposta ainda não foi enviada; as anteriores estão salvas.');
    expect(within(alert).getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    // kept on the device while it waits
    expect(pendingAnswers.load(SESSION)).toMatchObject({ position: 6 });

    offline = false;
    window.dispatchEvent(new Event('online'));
    expect(await screen.findByRole('status')).toHaveAttribute('data-result', 'correct');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });

  it('two tabs: an answer the API already has is refused, and the round is read again from the API', async () => {
    const questions = roundOf('T4.5', 1, 6, PAIRS);
    fakeApiRoutes({
      [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 6) }],
      [ANSWERS]: [409, { message: 'this question was already answered' }],
      // the other tab answered the 7th
      [STATE]: [200, kept(questions, 'T4.5', 7)],
    });
    pendingAnswers.save(SESSION, { position: 6, answer: { pairs: [0, 1, 2] }, timeMs: 900 });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    await user.click(await screen.findByRole('button', { name: 'Continuar rodada' }));
    expect(await screen.findByText('8/10')).toBeInTheDocument();
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });

  it('a round the API closed meanwhile (a stage closed, another day): says so, offers to go back', async () => {
    const questions = roundOf('T4.5', 1, 6, PAIRS);
    fakeApiRoutes({
      [RESUMABLE]: [200, { round: kept(questions, 'T4.5', 6) }],
      [ANSWERS]: [409, { message: 'this round is closed' }],
      [STATE]: [200, kept(questions, 'T4.5', 6, 'closed')],
    });
    pendingAnswers.save(SESSION, { position: 6, answer: { pairs: [0, 1, 2] }, timeMs: 900 });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T4.5/play');
    await user.click(await screen.findByRole('button', { name: 'Continuar rodada' }));
    expect(
      await screen.findByText('Esta rodada não pode mais continuar. Comece outra quando quiser.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toBeInTheDocument();
  });

  it('a sound question taken up again plays its sounds again: nothing is counted as heard before', async () => {
    const questions = roundOf('T1.2', 1, 2, (q) => q.kind === 'listen');
    fakeApiRoutes({ [RESUMABLE]: [200, { round: kept(questions, 'T1.2', 2) }] });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    await screen.findByRole('button', { name: 'Continuar rodada' });
    expect(sounds.playSound).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Continuar rodada' }));
    expect(await screen.findByText('3/10')).toBeInTheDocument();
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalled());
  });

  it('Desafio do dia: an interrupted try goes on at once, with no choice to start over (1 try a day)', async () => {
    const questions = roundOf('T1.2', 1, 3, (q) => q.kind === 'listen');
    const fetch = fakeApiRoutes({
      'GET /daily-challenge': [
        200,
        {
          date: '2026-12-22',
          substage: 'T1.2',
          game: 'listen',
          questionCount: 10,
          classmatesPlayed: 2,
          played: { correctCount: 3, total: 10, finished: false, durationSeconds: null, canResume: true },
        },
      ],
      'GET /students/me/summary': [200, { weekDays: [true, false, false, false, false, false, false], reviewCount: 0 }],
      [RESUMABLE]: [200, { round: { ...kept(questions, 'T1.2', 3), flow: 'daily_challenge' } }],
    });
    renderAt('/student/challenge/play');
    expect(await screen.findByText('4/10')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Começar nova rodada' })).not.toBeInTheDocument();
    expect(opened(fetch, '/daily-challenge/rounds')).toBe(false);
  });

  it('Desafio do dia: the start screen offers to go on with today’s interrupted try', async () => {
    fakeApiRoutes({
      'GET /daily-challenge': [
        200,
        {
          date: '2026-12-22',
          substage: 'T1.2',
          game: 'listen',
          questionCount: 10,
          classmatesPlayed: 2,
          played: { correctCount: 3, total: 10, finished: false, durationSeconds: null, canResume: true },
        },
      ],
    });
    renderAt('/student/challenge');
    expect(
      await screen.findByText('Você começou o desafio de hoje. Suas respostas estão guardadas.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar o desafio' })).toBeInTheDocument();
  });
});

describe('the answers kept on the device', () => {
  afterEach(() => localStorage.clear());

  it('belong to one user: another one logged in on the same device never sees them, and logging out forgets them', () => {
    session.set({ accessToken: 'a', user: student as never });
    pendingAnswers.save(SESSION, { position: 2, answer: { optionIndex: 1 }, timeMs: 10 });
    session.set({ accessToken: 'b', user: { ...student, id: 's2' } as never });
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
    pendingAnswers.clearAll('s2');
    session.set({ accessToken: 'a', user: student as never });
    expect(pendingAnswers.load(SESSION)).toBeUndefined();

    pendingAnswers.save(SESSION, { position: 2, answer: { optionIndex: 1 }, timeMs: 10 });
    pendingAnswers.clearAll('s1');
    expect(pendingAnswers.load(SESSION)).toMatchObject({ position: 2 });
    pendingAnswers.clearAll();
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });

  it('a kept answer older than a day, or that does not fit, is dropped', () => {
    session.set({ accessToken: 'a', user: student as never });
    pendingAnswers.save(SESSION, { position: 2, answer: { optionIndex: 1 }, timeMs: 10 });
    const key = Object.keys(localStorage).find((k) => k.startsWith('clube.pending-answer:'))!;
    const stored = JSON.parse(localStorage.getItem(key)!) as { savedAt: number };
    localStorage.setItem(key, JSON.stringify({ ...stored, savedAt: Date.now() - 25 * 3600_000 }));
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
    localStorage.setItem(key, '{"position":"x"}');
    expect(pendingAnswers.load(SESSION)).toBeUndefined();
  });
});
