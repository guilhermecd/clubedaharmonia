import { drawTrailRound } from '@clube/games';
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
  stopSounds: vi.fn(async () => {}),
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
    },
    { stage: 'T2', open: true, games: games(true, ['find', 'lightning'], []) },
    { stage: 'T3', open: false, games: games(false, [], ['find', 'listen']) },
  ],
};

describe('start screen, Treino livre, Desafio do dia and Revisão', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student as never });
    localStorage.setItem('clube.volumeChecked', '1');
  });

  it('the start screen: days in a row, the challenge on top and the other paths', async () => {
    fakeApiRoutes({
      'GET /trail': [200, trail],
      'GET /daily-challenge': [200, challenge],
      'GET /students/me/summary': [200, { streakDays: 4, reviewCount: 6 }],
    });
    renderAt('/student');
    expect(await screen.findByText('4 dias seguidos')).toBeInTheDocument();
    const card = await screen.findByRole('region', { name: 'Antes e depois' });
    expect(card).toHaveTextContent('Desafio do dia · 14 de dezembro');
    expect(card).toHaveTextContent('9 colegas já jogaram.');
    expect(within(card).getByRole('button', { name: 'Jogar o desafio' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Treino livre/ })).toHaveAttribute('href', '/student/practice');
    expect(screen.getByRole('link', { name: /Revisão/ })).toHaveTextContent('6 erros para treinar de novo');
  });

  it('after the try the challenge card shows only the student’s own result', async () => {
    fakeApiRoutes({
      'GET /trail': [200, trail],
      'GET /daily-challenge': [
        200,
        { ...challenge, played: { correctCount: 8, total: 10, finished: true, durationSeconds: 102 } },
      ],
      'GET /students/me/summary': [200, { streakDays: 0, reviewCount: 0 }],
    });
    renderAt('/student');
    const card = await screen.findByRole('region', { name: 'Antes e depois' });
    expect(card).toHaveTextContent('Você acertou 8 de 10 hoje. Amanhã tem outro desafio.');
    expect(within(card).queryByRole('button')).toBeNull();
    expect(screen.queryByText(/dias? seguidos?/)).toBeNull();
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
