import { type TrailQuestion, drawTrailRound, gradeAnswer } from '@clube/games';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
vi.mock('../components/molecules/staff-drawing', () => ({ drawStaff: vi.fn(async () => {}), STAFF_VIEWBOX: {} }));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const SESSION = '33333333-3333-4333-8333-333333333333';
const ANSWERS = `POST /games/sessions/${SESSION}/answers`;

/** What the API sends for a question: no answer in it (like the API's questionDto). */
function dto(q: TrailQuestion) {
  const pitched = (p: { note: { letter: string; accidental: number }; octave: number }) => ({
    letter: p.note.letter,
    accidental: p.note.accidental,
    octave: p.octave,
  });
  const keyboard = (k: {
    first: Parameters<typeof pitched>[0];
    whiteKeys: number;
    labels: boolean;
    lit: readonly number[];
  }) => ({
    ...k,
    first: pitched(k.first),
  });
  if (q.kind === 'find')
    return { kind: q.kind, index: q.index, keyboard: keyboard(q.keyboard), prompt: q.prompt, taps: q.taps };
  if (q.kind === 'staff') return { kind: q.kind, index: q.index, note: pitched(q.note), options: [] };
  const st = q.stimulus;
  return {
    kind: q.kind,
    index: q.index,
    options: q.options.map((letter) => ({ letter, accidental: 0 })),
    stimulus:
      st.type === 'key'
        ? { type: st.type, keyboard: keyboard(st.keyboard) }
        : st.type === 'gap'
          ? { type: st.type, sequence: st.sequence.map((l) => l ?? '') }
          : st,
  };
}

/** Fakes the API for one round: it grades with the shared rules, like the real one. */
function serve(substage: string, level: number, seed: number) {
  const questions = drawTrailRound(substage, level, seed);
  const sent: unknown[] = [];
  fakeApiRoutes({
    'POST /trail/rounds': [
      200,
      { sessionId: SESSION, stage: 'T2', substage, game: 'find', level, levels: 3, questions: questions.map(dto) },
    ],
    [ANSWERS]: (body) => {
      sent.push(body);
      const { position, ...answer } = body as { position: number; keys?: number[]; optionIndex?: number };
      const grade = gradeAnswer(
        questions[position]!,
        answer.keys ? { keys: answer.keys } : { optionIndex: answer.optionIndex! },
      );
      return [200, { isCorrect: grade.result === 'correct', ...grade, finished: position === 9, correctCount: 0 }];
    },
  });
  return { questions, sent };
}

describe('trail round on the keyboard', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: student as never }));

  it('"Toque todos os Dós": two taps send the answer; one Dó right is ~', async () => {
    const { questions, sent } = serve('T2.2', 3, 11);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.2/play');
    expect(await screen.findByRole('heading', { name: 'Toque todos os Dós' })).toBeInTheDocument();
    const keys = within(screen.getByRole('group', { name: 'Teclado com 14 teclas brancas' }));
    const whites = keys.getAllByRole('button', { name: /^Tecla branca/ });
    expect(whites).toHaveLength(14);

    // the first Dó: nothing is sent yet
    const firstC = whites.find((k) => k.dataset.midi === String(q.targets[0]))!;
    await user.click(firstC);
    expect(sent).toHaveLength(0);
    expect(screen.getByText('Falta 1 tecla.')).toBeInTheDocument();
    // a key next to it: the answer goes, with both taps
    await user.click(whites.find((k) => k.dataset.midi === String(q.targets[0]! + 2))!);
    expect(sent).toEqual([{ position: 0, keys: [q.targets[0], q.targets[0]! + 2], timeMs: expect.any(Number) }]);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Quase! Faltou um Dó.' })).toBeInTheDocument();
    expect(feedback).toHaveAttribute('data-result', 'partial');
  });

  it('a black key on a note question is wrong, with the sentence of the sheet', async () => {
    serve('T2.3', 3, 5);
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.3/play');
    await screen.findByRole('heading', { name: /^Toque o / });
    await user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('Essa tecla preta ainda não tem nome. Procure entre as brancas.');
  });

  it('T2.3 level 1 writes the names on the keys in the first questions', async () => {
    serve('T2.3', 1, 5);
    renderAt('/student/trail/part/T2.3/play');
    await screen.findByRole('heading', { name: /^Toque o / });
    expect(screen.getByRole('button', { name: 'Tecla Mi' })).toBeInTheDocument();
    expect(screen.getByText('Toda tecla tocada soa.')).toBeInTheDocument();
  });

  it('T2.4: a lit key and 4 names; T2.5: only text', async () => {
    serve('T2.4', 1, 5);
    renderAt('/student/trail/part/T2.4/play');
    expect(await screen.findByRole('heading', { name: 'Que nota é esta?' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Teclado com 7 teclas brancas e uma tecla acesa' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^(Dó|Ré|Mi|Fá|Sol|Lá|Si)$/ })).toHaveLength(4);
    cleanup();

    const { questions } = serve('T2.5', 2, 5);
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.5/play');
    const q = questions[0] as Extract<TrailQuestion, { kind: 'name' }>;
    expect(await screen.findByRole('heading', { name: /^Que nota vem (antes|depois) do / })).toBeInTheDocument();
    await user.keyboard(String(q.correctIndex + 1));
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: /^Isso! É o / })).toBeInTheDocument();
    // after the answer, the two names light up on the keyboard
    expect(screen.getByRole('img', { name: /acesos no teclado$/ })).toBeInTheDocument();
  });
});
