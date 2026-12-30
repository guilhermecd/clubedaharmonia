import { drawTrailRound } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({
  playNote: vi.fn(async () => {}),
  playKey: vi.fn(async () => {}),
  preloadPiano: vi.fn(),
}));
vi.mock('../audio/sounds', () => ({
  playSound: vi.fn(async () => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(),
  holdSounds: vi.fn(),
}));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };
const trail = {
  stages: [],
  current: { stage: 'T2', stageNumber: 2, substage: 'T2.3', substageNumber: 3, substageCount: 8, doneCount: 2 },
};
const challenge = {
  date: '2026-12-14',
  substage: 'T2.5',
  game: 'lightning',
  questionCount: 10,
  classmatesPlayed: 9,
  played: null,
};
const games = (open: boolean, available: string[], notInStage: string[]) =>
  ['find', 'lightning', 'listen', 'spot', 'pairs', 'place', 'sequence'].map((game) => ({
    game,
    available: open && available.includes(game),
    blocked: notInStage.includes(game) ? 'notInStage' : available.includes(game) ? null : 'notOpenYet',
  }));
const practice = {
  stages: [
    {
      stage: 'T1',
      open: true,
      games: games(true, ['listen'], ['find', 'lightning', 'spot', 'pairs', 'place', 'sequence']),
      parts: ['T1.1', 'T1.2'],
    },
    { stage: 'T2', open: true, games: games(true, ['find', 'lightning'], []), parts: ['T2.1', 'T2.2', 'T2.3'] },
    { stage: 'T3', open: false, games: games(false, [], ['find', 'listen']), parts: [] },
  ],
};

describe('start screen, Treino livre, Desafio do dia and Revisão', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });

  /** The start screen with a summary, the trail and the challenge (each one overridable). */
  const home = (over: Record<string, [number, unknown]> = {}) => {
    fakeApiRoutes({
      'GET /trail': [200, trail],
      'GET /daily-challenge': [200, challenge],
      'GET /students/me/summary': [200, { weekDays: [true, false, true, false, true, false, false], reviewCount: 6 }],
      ...over,
    });
    return renderAt('/student');
  };
  /** Buttons and links painted orange (the brand's accent): the start screen has only one. */
  const orange = () => [...document.querySelectorAll('a, button')].filter((e) => e.className.includes('bg-destaque'));
  const before = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  it('the start screen: the week, the trail as the main action, then the other paths in order', async () => {
    home();
    const week = await screen.findByRole('img', { name: '3 dias nesta semana: segunda, quarta e sexta' });
    expect(screen.getByText('3 dias nesta semana')).toBeInTheDocument();
    const trailCard = await screen.findByRole('region', { name: 'Trilha' });
    const others = screen.getByRole('heading', { name: 'Outros caminhos' });
    const challengeCard = await screen.findByRole('region', { name: 'Antes e depois' });
    const practiceLink = screen.getByRole('link', { name: /Treino livre/ });
    const reviewLink = screen.getByRole('link', { name: /Revisão/ });
    for (const [a, b] of [
      [screen.getByRole('heading', { name: 'Oi, Lia!' }), week],
      [week, trailCard],
      [trailCard, others],
      [others, challengeCard],
      [challengeCard, practiceLink],
      [practiceLink, reviewLink],
    ] as const)
      expect(before(a, b)).toBe(true);
    // the only orange button: "Continuar", to the current stage; the card itself is not a link
    const go = within(trailCard).getByRole('link', { name: 'Continuar' });
    expect(go).toHaveAttribute('href', '/student/trail/T2');
    expect(orange()).toEqual([go]);
    expect(trailCard.closest('a')).toBeNull();
    expect(within(challengeCard).getByRole('button', { name: 'Jogar o desafio' })).toBeInTheDocument();
    // a card like the other paths, not a filled block: the trail is the main action
    expect(challengeCard.className).toContain('bg-superficie');
    expect(challengeCard.className).not.toContain('bg-primaria');
    expect(within(trailCard).getByRole('link', { name: 'Ver o mapa da trilha' })).toHaveAttribute(
      'href',
      '/student/trail',
    );
    expect(challengeCard).toHaveTextContent('Desafio do dia · 14 de dezembro');
    expect(challengeCard).toHaveTextContent('9 colegas já jogaram.');
    expect(practiceLink).toHaveAttribute('href', '/student/practice');
    expect(reviewLink).toHaveTextContent('6 erros para treinar de novo');
  });

  it('the week: one day in the singular; an empty week starts here, never "0 dias"; nothing about missed days', async () => {
    home({
      'GET /students/me/summary': [200, { weekDays: [false, false, false, true, false, false, false], reviewCount: 0 }],
    });
    expect(await screen.findByRole('img', { name: '1 dia nesta semana: quinta' })).toBeInTheDocument();
  });

  it('an empty week', async () => {
    home({ 'GET /students/me/summary': [200, { weekDays: Array(7).fill(false), reviewCount: 0 }] });
    expect(await screen.findByRole('img', { name: 'Sua semana começa aqui.' })).toBeInTheDocument();
    expect(screen.getByText('Sua semana começa aqui.')).toBeInTheDocument();
    expect(screen.queryByText(/0 dias/)).toBeNull();
  });

  it('an older API without the 7 days: no week, never "undefined"', async () => {
    home({ 'GET /students/me/summary': [200, { streakDays: 4, reviewCount: 0 }] });
    await screen.findByRole('region', { name: 'Trilha' });
    expect(document.body).not.toHaveTextContent(/undefined|nesta semana|começa aqui/);
  });

  it("with the teacher's task, it stays on the trail card", async () => {
    home({
      'GET /trail': [
        200,
        {
          ...trail,
          assignment: {
            stage: 'T2',
            teacherName: 'César',
            dueDate: '2099-12-31',
            substages: ['T2.3', 'T2.4'],
            doneCount: 1,
          },
        },
      ],
    });
    const trailCard = await screen.findByRole('region', { name: /Trilha/ });
    expect(trailCard).toHaveTextContent('Tarefa');
    expect(trailCard).toHaveTextContent('1 de 2');
    expect(orange()).toHaveLength(1);
  });

  it('the whole trail done: the button opens the trail map', async () => {
    home({ 'GET /trail': [200, { ...trail, current: null }] });
    const trailCard = await screen.findByRole('region', { name: 'Trilha' });
    expect(within(trailCard).getByRole('link', { name: 'Ver o mapa da trilha' })).toHaveAttribute(
      'href',
      '/student/trail',
    );
  });

  it('the trail fails to load: the other paths still work', async () => {
    home({ 'GET /trail': [500, {}] });
    // a server error gets one more try (App.tsx) before the message
    expect(await screen.findByText('Não foi possível abrir a trilha.', {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Antes e depois' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Treino livre/ })).toBeInTheDocument();
    expect(orange()).toHaveLength(0);
  }, 12_000);

  it('an interrupted challenge still offers to go on, with the outlined button', async () => {
    home({
      'GET /daily-challenge': [
        200,
        {
          ...challenge,
          played: { correctCount: 3, total: 10, finished: false, durationSeconds: null, canResume: true },
        },
      ],
    });
    const card = await screen.findByRole('region', { name: 'Antes e depois' });
    const resume = within(card).getByRole('button', { name: 'Continuar o desafio' });
    expect(resume.className).not.toContain('bg-destaque');
    await screen.findByRole('region', { name: 'Trilha' });
    expect(orange()).toHaveLength(1);
  });

  it('after the try the challenge card shows only the student’s own result', async () => {
    home({
      'GET /daily-challenge': [
        200,
        { ...challenge, played: { correctCount: 8, total: 10, finished: true, durationSeconds: 102 } },
      ],
      'GET /students/me/summary': [200, { weekDays: Array(7).fill(false), reviewCount: 0 }],
    });
    const card = await screen.findByRole('region', { name: 'Antes e depois' });
    expect(card).toHaveTextContent('Você acertou 8 de 10 hoje. Amanhã tem outro desafio.');
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('Treino livre: closed stages and games the stage lacks cannot be chosen', async () => {
    const fetch = fakeApiRoutes({ 'GET /practice': [200, practice] });
    const user = userEvent.setup();
    const router = renderAt('/student/practice');
    expect(await screen.findByRole('heading', { name: 'Treine o que quiser' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'T2' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'T3, ainda fechada' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Ouça e responda/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Monte a sequência/ })).toBeDisabled();
    // not a game: a separate switch, off until the stage is passed
    expect(screen.queryByRole('radio', { name: /Contra o relógio/ })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Contra o relógio' })).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Relâmpago/ }));
    await user.click(screen.getByRole('button', { name: 'T1' }));
    expect(screen.getByRole('radio', { name: /Ouça e responda/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Ache no instrumento/ })).toHaveAccessibleName(/Não tem na T1/);
    await user.click(screen.getByRole('button', { name: 'Jogar 10 perguntas' }));
    expect(router.state.location.search).toBe('?stage=T1&game=listen');
    expect(fetch).toHaveBeenCalled();
  });

  it('Treino livre of one part: the part instead of the game, every open part of the stage, and back', async () => {
    const titles = ptBR.trail.substages as unknown as Record<string, Record<string, string>>;
    fakeApiRoutes({ 'GET /practice': [200, practice] });
    const user = userEvent.setup();
    const router = renderAt('/student/practice');
    const part = await screen.findByRole('combobox', { name: '2. Parte' });
    // the whole stage by default, as before
    expect(part).toHaveValue('');
    expect(
      within(part)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todas as partes abertas', ...['1', '2', '3'].map((n) => `T2.${n} · ${titles.T2![n]}`)]);
    expect(screen.getByRole('group', { name: '3. Jogo' })).toBeInTheDocument();

    // a part plays its own games: no game to choose
    await user.selectOptions(part, 'T2.2');
    expect(screen.queryByRole('group', { name: '3. Jogo' })).not.toBeInTheDocument();
    expect(screen.getByText(ptBR.modes.practice.partLine)).toBeInTheDocument();
    // another stage: back to every part
    await user.click(screen.getByRole('button', { name: 'T1' }));
    expect(screen.getByRole('combobox', { name: '2. Parte' })).toHaveValue('');
    await user.selectOptions(screen.getByRole('combobox', { name: '2. Parte' }), 'T1.2');
    await user.click(screen.getByRole('button', { name: 'Jogar 10 perguntas' }));
    expect(router.state.location.search).toBe('?stage=T1&part=T1.2');
  });

  it('Revisão: each error with where it came from, the subject, the last answer and its 2 dots', async () => {
    const q = drawTrailRound('T2.3', 1, 3).find((x) => x.kind === 'find' && x.prompt.type === 'note')!;
    if (q.kind !== 'find' || q.prompt.type !== 'note') throw new Error('expected a T2.3 note question');
    const k = q.keyboard;
    const question = {
      kind: 'find',
      index: 0,
      keyboard: {
        first: { letter: k.first.note.letter, accidental: 0, octave: k.first.octave },
        whiteKeys: k.whiteKeys,
        labels: k.labels,
        lit: [...k.lit],
      },
      prompt: q.prompt,
      taps: q.taps,
    };
    fakeApiRoutes({
      'GET /review': [
        200,
        {
          items: [
            {
              id: 'i1',
              stage: 'T2',
              substage: 'T2.3',
              source: 'trail',
              question,
              rightAnswer: { keys: [...q.targets] },
              lastAnswer: { keys: [q.targets[0]! + 2] },
              misses: 2,
              hits: 1,
              level: null,
              pair: null,
            },
            {
              id: 'i2',
              stage: 'T1',
              substage: 'T1.3',
              source: 'daily_challenge',
              question,
              rightAnswer: { optionIndex: 0 },
              lastAnswer: { optionIndex: 1 },
              misses: 4,
              hits: 0,
              level: 1,
              pair: null,
            },
          ],
        },
      ],
    });
    renderAt('/student/review');
    expect(await screen.findByRole('heading', { name: '2 erros para treinar' })).toBeInTheDocument();
    const [item, sound] = screen.getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(item).toHaveTextContent('T2 · Toque a nota');
    expect(item).toHaveTextContent(/Você tocou (o .+|numa tecla preta) \(2 vezes\)/);
    expect(within(item).getByRole('img', { name: '1 de 2 acertos' })).toBeInTheDocument();
    // a sound error: the part at its level, where it happened, how many times; never "Som 2"
    expect(sound).toHaveTextContent('T1 · subiu ou desceu');
    expect(sound).toHaveTextContent('no Desafio do dia');
    expect(sound).toHaveTextContent('Errou 4 vezes');
    expect(sound).not.toHaveTextContent(/Som \d/);
    expect(screen.getByRole('button', { name: 'Revisar os 2' })).toBeInTheDocument();
  });
});
