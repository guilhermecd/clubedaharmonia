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
const sounds = vi.hoisted(() => ({
  playSound: vi.fn(async (_sound: unknown) => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(async () => {}),
}));
vi.mock('../audio/sounds', () => sounds);
vi.mock('../components/molecules/staff-drawing', () => ({ drawStaff: vi.fn(async () => {}), staffHeight: () => 84 }));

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
  const names = (letters: readonly string[]) => letters.map((letter) => ({ letter, accidental: 0 }));
  if (q.kind === 'find') {
    const prompt = q.prompt.type === 'staff' ? { type: 'staff', note: pitched(q.prompt.note) } : q.prompt;
    return { kind: q.kind, index: q.index, keyboard: keyboard(q.keyboard), prompt, taps: q.taps };
  }
  if (q.kind === 'staff') return { kind: q.kind, index: q.index, note: pitched(q.note), options: names(q.options) };
  if (q.kind === 'staffText') {
    const { kind, index, ask, clef } = q;
    return { kind, index, ask, clef, notes: q.notes.map(pitched), choices: q.options };
  }
  if (q.kind === 'listen') {
    return {
      kind: q.kind,
      index: q.index,
      ask: q.prompt,
      sounds: q.sounds,
      answers: q.options.map((o) =>
        o.kind === 'contour'
          ? { kind: o.kind, heights: o.value }
          : o.kind === 'names'
            ? { kind: o.kind, letters: o.value }
            : o.kind === 'staff'
              ? { kind: o.kind, notes: o.value.map(pitched) }
              : { kind: o.kind, value: o.value },
      ),
      ...(q.startLetter ? { startLetter: q.startLetter } : {}),
      ...(q.melodyKeys ? { melodyKeys: q.melodyKeys } : {}),
    };
  }
  const st = q.stimulus;
  return {
    kind: q.kind,
    index: q.index,
    options: names(q.options),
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
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });

  it('"Toque todos os Dós": two taps send the answer; one Dó right is ~', async () => {
    const { questions, sent } = serve('T2.2', 3, 11);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'find' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.2/play');
    expect(await screen.findByRole('heading', { name: 'Toque todos os Dós' })).toBeInTheDocument();
    const keys = within(screen.getByRole('group', { name: 'Teclado com 8 teclas brancas' }));
    const whites = keys.getAllByRole('button', { name: /^Tecla branca/ });
    expect(whites).toHaveLength(8);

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

describe('Ouça e responda', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.removeItem('clube.volumeChecked');
    sounds.playSound.mockClear();
  });

  it('asks "Você está ouvindo?" once, then plays Som 1 and Som 2 on their own', async () => {
    const { questions } = serve('T1.2', 1, 9);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    expect(await screen.findByRole('heading', { name: 'Você está ouvindo?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Não ouvi' }));
    expect(screen.getByRole('status')).toHaveTextContent('Aumente o volume');
    await user.click(screen.getByRole('button', { name: 'Sim, estou ouvindo' }));
    expect(localStorage.getItem('clube.volumeChecked')).toBe('1');

    expect(await screen.findByRole('heading', { name: /^Qual som é mais (agudo|grave)\?$/ })).toBeInTheDocument();
    await vi.waitFor(() => expect(sounds.playSound).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(sounds.playSound.mock.calls.map((c) => c[0])).toEqual(q.sounds);
    // any sound plays again
    await user.click(screen.getByRole('button', { name: 'Ouvir o Som 2' }));
    expect(sounds.playSound).toHaveBeenCalledTimes(3);

    await user.click(screen.getAllByRole('button', { name: /^Som [12]$/ })[q.correctIndex]!);
    const feedback = await screen.findByRole('status');
    expect(within(feedback).getByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    expect(feedback).toHaveTextContent(`O Som ${q.correctIndex + 1} é mais`);
  });

  it('T1.6: instruments as figure and name', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    serve('T1.6', 4, 3);
    renderAt('/student/trail/part/T1.6/play');
    expect(await screen.findByRole('heading', { name: 'Que instrumento é este?' })).toBeInTheDocument();
    const answers = screen.getByRole('region', { name: 'Respostas' });
    expect(within(answers).getAllByRole('button')).toHaveLength(4);
    expect(within(answers).getAllByRole('button')[0]!.querySelector('svg')).not.toBeNull();
  });

  it('T2.7: after a mistake the melody plays again with its keys lit on a keyboard', async () => {
    localStorage.setItem('clube.volumeChecked', '1');
    const { questions } = serve('T2.7', 1, 4);
    const q = questions[0] as Extract<TrailQuestion, { kind: 'listen' }>;
    const user = userEvent.setup();
    renderAt('/student/trail/part/T2.7/play');
    await screen.findByRole('heading', { name: 'A melodia subiu ou desceu?' });
    await user.keyboard(String(((q.correctIndex + 1) % 2) + 1));
    const feedback = await screen.findByRole('status');
    expect(feedback).toHaveTextContent('Ouça de novo: as teclas acendem.');
    expect(screen.getByRole('img', { name: 'As teclas da melodia, acendendo uma de cada vez' })).toBeInTheDocument();
  });
});

describe('T3: the staff', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
    sounds.playSound.mockClear();
  });

  /** Opens a round and answers its first question, right or wrong, with the number keys. */
  async function answerFirst(substage: string, level: number, right: boolean) {
    const { questions } = serve(substage, level, 5);
    const q = questions[0]!;
    const user = userEvent.setup();
    renderAt(`/student/trail/part/${substage}/play`);
    await screen.findByRole('region', { name: 'Respostas' });
    if (q.kind !== 'find') {
      await user.keyboard(String((right ? q.correctIndex : (q.correctIndex + 1) % q.options.length) + 1));
    }
    return { q, user };
  }

  it('T3.1: words over a staff without a clef', async () => {
    const { q } = await answerFirst('T3.1', 2, false);
    if (q.kind !== 'staffText') throw new Error('staffText');
    expect(screen.getByRole('heading', { name: 'Em que linha está a nota?' })).toBeInTheDocument();
    const feedback = await screen.findByRole('status');
    const number = q.options[q.correctIndex]!.slice(-1);
    expect(within(feedback).getByRole('heading')).toHaveTextContent(`${number}ª linha`);
    expect(feedback).toHaveAttribute('data-result', 'wrong');
  });

  it('T3.2: after the answer the two notes sound in order', async () => {
    await answerFirst('T3.2', 1, true);
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
    const sound = sounds.playSound.mock.calls[0]![0] as { events: unknown[] };
    expect(sound.events).toHaveLength(2);
  });

  it('T3.6: a wrong key shows the note asked and the note tapped; a black key only says so', async () => {
    const { q, user } = await answerFirst('T3.6', 1, false);
    if (q.kind !== 'find' || q.prompt.type !== 'staff') throw new Error('find on the staff');
    const keys = screen.getByRole('region', { name: 'Respostas' });
    const other = within(keys)
      .getAllByRole('button', { name: /^Tecla branca/ })
      .find((k) => k.dataset.midi !== String(q.targets[0]))!;
    await user.click(other);
    expect(
      await screen.findByRole('img', { name: 'Na pauta, a nota pedida e a nota que você tocou' }),
    ).toBeInTheDocument();
    cleanup();

    const again = await answerFirst('T3.6', 1, false);
    await again.user.click(screen.getByRole('button', { name: 'Tecla preta 1' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Você tocou uma tecla preta');
    expect(
      screen.queryByRole('img', { name: 'Na pauta, a nota pedida e a nota que você tocou' }),
    ).not.toBeInTheDocument();
  });

  it('T3.7: two staves to choose from, told apart without the note names', async () => {
    const { questions } = serve('T3.7', 1, 5);
    const q = questions[0]!;
    if (q.kind !== 'listen') throw new Error('listen');
    const user = userEvent.setup();
    renderAt('/student/trail/part/T3.7/play');
    const answers = await screen.findByRole('region', { name: 'Respostas' });
    const buttons = within(answers).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const b of buttons) expect(b).not.toHaveAccessibleName(/Dó|Ré|Mi|Fá|Sol|Lá|Si/);
    await user.click(buttons[q.correctIndex]!);
    expect(await screen.findByRole('heading', { name: 'Isso!' })).toBeInTheDocument();
  });
});
