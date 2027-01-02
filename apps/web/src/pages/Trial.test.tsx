import { drawTrailRound, publicQuestion } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { formatNote } from '@clube/theory';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { levelText } from '../game-text/trail-text';
import i18n from '../i18n';
import { AVAILABILITY, OPEN_TRAIL, fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
vi.mock('../components/molecules/staff-drawing', async (original) => ({
  ...(await original<object>()),
  drawStaff: vi.fn(async () => {}),
}));

const CLASS = 'c1';
const SESSION = '11111111-1111-4111-8111-111111111111';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;
const OPEN = `POST /classrooms/${CLASS}/trail/trial-rounds`;
// T3.5, only the questions with a note on the staff and 4 names
const questions = [1, 2, 3, 4, 5]
  .flatMap((seed) => drawTrailRound('T3.5', 2, seed))
  .flatMap((q) => (q.kind === 'staff' ? [q] : []))
  .slice(0, 10)
  .map((q, index) => ({ ...q, index }));
const round = {
  sessionId: SESSION,
  stage: 'T3',
  substage: 'T3.5',
  game: 'lightning',
  level: 2,
  levels: 2,
  questions: questions.map(publicQuestion),
};
/** The API grading an answer, like the real one does. */
const grade = (body: unknown): [number, unknown] => {
  const { position, optionIndex } = body as { position: number; optionIndex: number };
  const correctIndex = questions[position]!.correctIndex;
  const isCorrect = optionIndex === correctIndex;
  return [
    200,
    { isCorrect, result: isCorrect ? 'correct' : 'wrong', correctIndex, finished: position === 9, correctCount: 0 },
  ];
};
const name = (i: number, option: number) =>
  formatNote({ letter: questions[i]!.options[option]!, accidental: 0 }, { naming: 'solfege' });
const PLAY = `/teacher/classrooms/${CLASS}/try/T3.5/play?level=2`;
const stages = OPEN_TRAIL.map((stage) => ({
  stage: stage.id,
  doneCount: 0,
  inProgressCount: 0,
  notStartedCount: 0,
  parts: stage.substages.map((p) => ({
    substage: p.id,
    ready: p.assetsReady,
    released: false,
    doneCount: 0,
    inProgressCount: 0,
    notStartedCount: 0,
  })),
}));
const classRoutes = (students: object[] = []) => ({
  [`GET /classrooms/${CLASS}`]: [200, { id: CLASS, name: 'Teoria 1', inviteCode: 'ABC234' }] as [number, unknown],
  [`GET /classrooms/${CLASS}/trail`]: [200, { stages, students }] as [number, unknown],
});

describe('the teacher tries the trail', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser }));

  it('every level of every part says what it asks', () => {
    for (const part of OPEN_TRAIL.flatMap((s) => s.substages)) {
      for (let level = 1; level <= part.levels; level++) {
        expect(levelText(i18n.t, part.id, level), `${part.id} level ${level}`).toEqual(expect.any(String));
      }
    }
  });

  it('a class with no students yet: the stage shows its parts, and hides them again', async () => {
    fakeApiRoutes(classRoutes());
    const user = userEvent.setup();
    const router = renderAt(`/teacher/classrooms/${CLASS}/trail`);
    const t2 = await screen.findByRole('button', { name: 'T2 · Notas no teclado' });
    expect(t2).toHaveAttribute('aria-expanded', 'false');
    // stages still without content do not open
    expect(screen.queryByRole('button', { name: /^T5 · / })).not.toBeInTheDocument();

    await user.click(t2);
    expect(t2).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('link', { name: /^Experimentar a T2\.\d$/ })).toHaveLength(8);
    expect(router.state.location.search).toBe('?stage=T2');
    await user.click(t2);
    expect(screen.queryByRole('link', { name: /^Experimentar a/ })).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('');

    await user.click(t2);
    await user.click(screen.getByRole('link', { name: 'Experimentar a T2.3' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T2.3`);
  });

  it('level 1 comes chosen; a part with a card shows it before the round', async () => {
    fakeApiRoutes({});
    const user = userEvent.setup();
    const router = renderAt(`/teacher/classrooms/${CLASS}/try/T2.3`);
    expect(await screen.findAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: /^Nível 1/ })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: /^Nível 3/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T2.3/card`);
    expect(screen.getByRole('heading', { name: ptBR.trail.card.T2[3].title })).toBeInTheDocument();
    fakeApiRoutes({ [OPEN]: [500, {}] });
    await user.click(screen.getByRole('button', { name: 'Começar' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T2.3/play`);
    expect(router.state.location.search).toBe('?level=3');
  });

  it('T5-O19 (homologação): each variant is a choice of its own, kept in the address of the round', async () => {
    fakeApiRoutes({ [OPEN]: [500, {}], [AVAILABILITY]: [200, { stages: ['T1', 'T2', 'T3', 'T4', 'T5'] }] });
    const user = userEvent.setup();
    const router = renderAt(`/teacher/classrooms/${CLASS}/try/T5.8`);
    expect((await screen.findAllByRole('radio')).map((r) => r.getAttribute('value'))).toEqual(['1', '2A', '2B', '2C']);
    await user.click(screen.getByRole('radio', { name: /^Nível 2 · variante B/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(router.state.location.search).toBe('?level=2&variant=B');
    await user.click(screen.getByRole('button', { name: 'Começar' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T5.8/play`);
    expect(router.state.location.search).toBe('?level=2&variant=B');
  });

  it('a part without a card goes straight to the round', async () => {
    fakeApiRoutes({ [OPEN]: [500, {}] });
    const user = userEvent.setup();
    const router = renderAt(`/teacher/classrooms/${CLASS}/try/T3.4`);
    await user.click(await screen.findByRole('button', { name: 'Começar' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T3.4/play`);
  });

  it('plays the round at the level chosen and ends with the mistakes and three ways on', async () => {
    const sent: unknown[] = [];
    fakeApiRoutes({
      ...classRoutes(),
      [OPEN]: (body) => {
        sent.push(body);
        return [200, round];
      },
      [ANSWERS]: grade,
    });
    const user = userEvent.setup();
    const router = renderAt(PLAY);
    expect(await screen.findByRole('heading', { name: 'Que nota é esta?' })).toBeInTheDocument();
    expect(screen.getByText('Modo professor · não conta para a turma')).toBeInTheDocument();
    expect(sent).toEqual([{ substage: 'T3.5', level: 2 }]);

    // question 1 wrong, by keyboard shortcut; the other 9 right
    for (let i = 0; i < 10; i++) {
      const option = i === 0 ? (questions[0]!.correctIndex + 1) % 4 : questions[i]!.correctIndex;
      await user.keyboard(String(option + 1));
      const feedback = await screen.findByRole('status');
      expect(within(feedback).getByRole('heading', { name: i === 0 ? /^Era / : /^Isso! É / })).toBeInTheDocument();
      // Enter goes on: the Continue button has the focus
      await user.keyboard('{Enter}');
    }
    expect(await screen.findByText('Você acertou 9 de 10.')).toBeInTheDocument();
    expect(screen.getByText('Modo professor · não conta para a turma')).toBeInTheDocument();
    expect(screen.getByText('T3.5 · Dó central · nível 2')).toBeInTheDocument();
    expect(screen.getByText(/^Era .*\. Você respondeu /)).toBeInTheDocument();
    expect(screen.queryByText(/liberado|Precisava|Níveis da parte/)).not.toBeInTheDocument();

    // again: another round at the same level
    await user.click(screen.getByRole('button', { name: 'Jogar de novo' }));
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(router.state.location.pathname).toContain('/play');
  });

  it('from Trilhas, with no class: tries a part and goes back to the same stage', async () => {
    const sent: unknown[] = [];
    fakeApiRoutes({
      'GET /classrooms': [200, []],
      'POST /trail/trial-rounds': (body) => {
        sent.push(body);
        return [200, round];
      },
      [ANSWERS]: grade,
    });
    const user = userEvent.setup();
    const router = renderAt('/teacher/trails');
    await user.click(await screen.findByRole('button', { name: 'T3 · Pauta e clave de sol' }));
    await user.click(screen.getByRole('link', { name: 'Experimentar a T3.5' }));
    expect(router.state.location.pathname).toBe('/teacher/trails/try/T3.5');
    await user.click(screen.getByRole('radio', { name: /^Nível 2/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(router.state.location.pathname).toBe('/teacher/trails/try/T3.5/card');
    await user.click(screen.getByRole('button', { name: 'Começar' }));
    for (let i = 0; i < 10; i++) {
      await screen.findByRole('heading', { name: 'Que nota é esta?' });
      await user.keyboard(String(questions[i]!.correctIndex + 1));
      await screen.findByRole('status');
      await user.keyboard('{Enter}');
    }
    expect(sent).toEqual([{ substage: 'T3.5', level: 2 }]);
    await user.click(await screen.findByRole('button', { name: 'Voltar às Trilhas' }));
    expect(router.state.location.pathname + router.state.location.search).toBe('/teacher/trails?stage=T3');
    expect(await screen.findByRole('link', { name: 'Experimentar a T3.5' })).toBeInTheDocument();
  });

  it('"Outro nível" keeps the level chosen and does not show the card again', async () => {
    fakeApiRoutes({ [OPEN]: [500, {}] });
    const user = userEvent.setup();
    const router = renderAt(`/teacher/classrooms/${CLASS}/try/T2.3?level=2&again=1`);
    expect(await screen.findByRole('radio', { name: /^Nível 2/ })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Começar' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/try/T2.3/play`);
  });

  it('leaves at once with no answers; with answers, asks in an app dialog first', async () => {
    fakeApiRoutes({ ...classRoutes(), [OPEN]: [200, round], [ANSWERS]: grade });
    const user = userEvent.setup();
    const router = renderAt(PLAY);
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    // back to the class's trail, with the same stage open
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/trail`);
    expect(router.state.location.search).toBe('?stage=T3');
    expect(await screen.findByRole('link', { name: 'Experimentar a T3.5' })).toBeInTheDocument();

    await router.navigate(PLAY);
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    await user.keyboard('1');
    await screen.findByRole('status');
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    const dialog = screen.getByRole('dialog', { name: 'Sair da rodada?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(
      within(dialog).getByText('Sua resposta fica guardada. Você pode continuar esta rodada depois.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Continuar jogando' })).toHaveFocus();

    // the focus stays inside; Esc means keep playing
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Sair' })).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Continuar jogando' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // a click outside also keeps playing; "Sair" leaves
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    await user.click(screen.getByTestId('exit-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(router.state.location.pathname).toBe(`/teacher/classrooms/${CLASS}/trail`);
  });

  it('sends each answer to the API and, if it fails, asks calmly to try again', async () => {
    const user = userEvent.setup();
    let fail = true;
    const fetchMock = fakeApiRoutes({
      [OPEN]: [200, round],
      [ANSWERS]: (body) => (fail ? [500, { message: 'down' }] : grade(body)),
    });
    renderAt(PLAY);
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    await user.click(screen.getByRole('button', { name: name(0, 0) }));
    // never said to be saved: the answer did not reach the API
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível enviar sua resposta.');
    expect(alert).not.toHaveTextContent(/salv|guardad/);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // "Tentar novamente" sends the same answer again; this time the API answers
    fail = false;
    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const answers = fetchMock.mock.calls
      .filter(([url]) => String(url).endsWith('/answers'))
      .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>);
    expect(answers.at(-1)).toMatchObject({ position: 0, optionIndex: 0, timeMs: expect.any(Number) });
  });

  it('a student cannot open it, and an empty dashboard says how to get there', async () => {
    fakeApiRoutes({
      'GET /schools': [200, [{ id: 's1', name: 'Escola', role: 'owner' }]],
      'GET /classrooms': [200, []],
    });
    renderAt('/teacher');
    expect(await screen.findByText(ptBR.trial.withoutClass)).toBeInTheDocument();
    session.set({ accessToken: 'token', user: { ...teacherUser, kind: 'student', nickname: 'Lia' } });
    const router = renderAt(`/teacher/classrooms/${CLASS}/try/T2.3`);
    expect(router.state.location.pathname).not.toContain('/try/');
  });
});
