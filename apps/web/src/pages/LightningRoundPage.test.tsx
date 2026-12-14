import { drawTrebleReadingRound } from '@clube/games';
import { formatNote } from '@clube/theory';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

vi.mock('../audio/piano', () => ({ playNote: vi.fn(async () => {}), preloadPiano: vi.fn() }));
vi.mock('../components/molecules/staff-drawing', () => ({ drawStaff: vi.fn(async () => {}), staffHeight: () => 84 }));

const SEED = 2026;
const questions = drawTrebleReadingRound(SEED);
const SESSION = '11111111-1111-4111-8111-111111111111';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;
// what the API sends: no right answers
const round = {
  sessionId: SESSION,
  stage: 'T3',
  questions: questions.map((q) => ({
    index: q.index,
    note: { letter: q.note.note.letter, accidental: 0, octave: q.note.octave },
    options: q.options.map((o) => ({ letter: o.letter, accidental: 0 })),
  })),
};
/** The API grading an answer, like the real one does from the seed. */
const grade = (body: unknown): [number, unknown] => {
  const { position, optionIndex } = body as { position: number; optionIndex: number };
  const correctIndex = questions[position]!.correctIndex;
  return [200, { isCorrect: optionIndex === correctIndex, correctIndex, finished: position === 9, correctCount: 0 }];
};
const name = (i: number, option: number) => formatNote(questions[i]!.options[option]!, { naming: 'solfege' });

describe('Lightning round (T3)', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: teacherUser });
    fakeApiRoutes({ 'POST /games/lightning/rounds': [200, round], [ANSWERS]: grade });
  });

  it('asks, shows the feedback and counts the score at the end', async () => {
    const user = userEvent.setup();
    renderAt('/play/lightning/t3');
    expect(await screen.findByRole('heading', { name: 'Que nota é esta?' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Uma nota na pauta, clave de sol' })).toBeInTheDocument();

    // question 1 right, by click
    await user.click(screen.getByRole('button', { name: name(0, questions[0]!.correctIndex) }));
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: /^Isso! É / })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^A nota .* na pauta/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    // question 2 wrong, by keyboard shortcut
    const wrong = (questions[1]!.correctIndex + 1) % 4;
    await user.keyboard(String(wrong + 1));
    expect(within(await screen.findByRole('status')).getByRole('heading', { name: /^Era / })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: new RegExp(`^${name(1, wrong)}\\s*\\(errada\\)$`) })).toBeDisabled();
    // Enter goes on: the Continue button has the focus
    await user.keyboard('{Enter}');

    // the other 8 right
    for (let i = 2; i < 10; i++) {
      await user.keyboard(String(questions[i]!.correctIndex + 1));
      await screen.findByRole('status');
      await user.keyboard('{Enter}');
    }
    expect(await screen.findByText('Você acertou 9 de 10')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Créditos dos sons' })).toHaveAttribute('href', '/credits');
  });

  it('shows the 4 neighbour names in scale order, in Dó-Ré-Mi', async () => {
    renderAt('/play/lightning/t3');
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    const labels = [0, 1, 2, 3].map((i) => name(0, i));
    for (const label of labels) expect(screen.getByRole('button', { name: label })).toBeEnabled();
    expect(labels.every((l) => /^(Dó|Ré|Mi|Fá|Sol|Lá|Si)$/.test(l))).toBe(true);
  });

  it('leaves at once with no answers; with answers, asks in an app dialog first', async () => {
    const user = userEvent.setup();
    const router = renderAt('/play/lightning/t3');
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    expect(router.state.location.pathname).toBe('/teacher');

    await router.navigate('/play/lightning/t3');
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    await user.keyboard('1');
    await screen.findByRole('status');
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    const dialog = screen.getByRole('dialog', { name: 'Sair da rodada?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('Você perde a resposta desta rodada.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Continuar jogando' })).toHaveFocus();

    // the focus stays inside; Esc means keep playing
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Sair' })).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Continuar jogando' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/play/lightning/t3');

    // a click outside also keeps playing; "Sair" leaves
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    await user.click(screen.getByTestId('exit-backdrop'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(router.state.location.pathname).toBe('/teacher');
  });

  it('sends each answer to the API and, if it fails, asks calmly to try again', async () => {
    const user = userEvent.setup();
    let fail = true;
    const fetchMock = fakeApiRoutes({
      'POST /games/lightning/rounds': [200, round],
      [ANSWERS]: (body) => (fail ? [500, { message: 'down' }] : grade(body)),
    });
    renderAt('/play/lightning/t3');
    await screen.findByRole('heading', { name: 'Que nota é esta?' });

    await user.click(screen.getByRole('button', { name: name(0, 0) }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não deu para conferir. Tente de novo.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // the keys open again; this time the API answers
    fail = false;
    await user.click(screen.getByRole('button', { name: name(0, 0) }));
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    const sent = fetchMock.mock.calls
      .filter(([url]) => String(url).endsWith('/answers'))
      .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>);
    expect(sent.at(-1)).toMatchObject({ position: 0, optionIndex: 0, timeMs: expect.any(Number) });
  });
});
