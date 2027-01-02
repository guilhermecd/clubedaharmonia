import { drawTrebleReadingRound, publicQuestion } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { fakeApiRoutes, renderAt } from '../testing/render';

vi.mock('../audio/piano', () => ({ playNote: vi.fn(async () => {}), preloadPiano: vi.fn() }));
vi.mock('../components/molecules/staff-drawing', async (original) => ({
  ...(await original<object>()),
  drawStaff: vi.fn(async () => {}),
}));

const student = { id: 's1', kind: 'student', name: null, nickname: 'Lia', email: null };

const stage = (id: string, block: string, state: string, extra: object = {}) => ({
  stage: id,
  block,
  state,
  substageCount: 0,
  doneCount: 0,
  currentNumber: null,
  openedByTeacher: false,
  ...extra,
});
const trail = {
  stages: [
    stage('T1', 'A', 'done', { substageCount: 7, doneCount: 5 }),
    stage('T2', 'A', 'open', { substageCount: 8, doneCount: 2, currentNumber: 3 }),
    stage('T3', 'A', 'locked', { substageCount: 8 }),
    ...['T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'].map((id, i) =>
      stage(id, i === 0 ? 'A' : i < 3 ? 'B' : 'C', 'comingSoon'),
    ),
  ],
  current: { stage: 'T2', stageNumber: 2, substage: 'T2.3', substageNumber: 3, substageCount: 8, doneCount: 2 },
};
const part = (n: number, state: string, extra: object = {}) => ({
  substage: `T2.${n}`,
  number: n,
  game: 'find',
  state,
  levels: 3,
  level: 1,
  goodRounds: 0,
  roundsNeeded: 2,
  hasCard: false,
  cardSeen: false,
  playable: false,
  openedByTeacher: false,
  ...extra,
});

describe('trail screens', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: student as never }));

  it('the start screen shows the current stage and part', async () => {
    fakeApiRoutes({ 'GET /trail': [200, trail] });
    renderAt('/student');
    expect(await screen.findByRole('heading', { name: 'Oi, Lia!' })).toBeInTheDocument();
    const card = await screen.findByRole('region', { name: 'Trilha' });
    expect(within(card).getByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/student/trail/T2');
    expect(within(card).getByRole('link', { name: 'Ver o mapa da trilha' })).toHaveAttribute('href', '/student/trail');
    expect(card).toHaveTextContent('T2 · Notas no teclado');
    expect(card).not.toHaveTextContent('etapa 2 de 12');
    expect(card).toHaveTextContent('parte 3 de 8 · Toque a nota');
  });

  it('the map shows done, open, locked and coming-soon stages', async () => {
    fakeApiRoutes({ 'GET /trail': [200, trail] });
    renderAt('/student/trail');
    expect(await screen.findByRole('link', { name: /T1 · O som/ })).toBeInTheDocument();
    expect(screen.getByText('Fase 1 · 1 de 12 etapas concluídas')).toBeInTheDocument();
    expect(screen.getByText(ptBR.trail.goals.phase1)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /T1 · O som\s*Concluída/ })).toHaveAttribute('href', '/student/trail/T1');
    expect(screen.getByRole('link', { name: /T2 · Notas no teclado\s*parte 3 de 8/ })).toBeInTheDocument();
    // closed stages are not links
    expect(screen.getByText('Abre depois da T2')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /T3/ })).not.toBeInTheDocument();
    expect(screen.getAllByText('em breve')).toHaveLength(9);
    expect(screen.getByRole('heading', { name: 'Bloco B · Duração' })).toBeInTheDocument();
  });

  it('a stage lists its parts; a part whose game is not ready cannot start', async () => {
    fakeApiRoutes({
      'GET /trail/stages/T2': [
        200,
        {
          stage: 'T2',
          stageNumber: 2,
          state: 'open',
          substages: [part(1, 'done'), part(2, 'done'), part(3, 'open', { level: 2 }), part(4, 'locked')],
        },
      ],
    });
    renderAt('/student/trail/T2');
    expect(await screen.findByText('2 de 4 partes feitas')).toBeInTheDocument();
    // what the stage trains: a real list, between the progress bar and the parts, fixed
    const goals = screen.getByRole('list', { name: 'Nesta etapa você vai treinar:' });
    expect(
      within(goals)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(Object.values(ptBR.trail.goals.stages.T2));
    // a part is done: under the parts, so the current one comes first on the phone
    const lastPart = screen.getByText('Que nota é esta?');
    expect(lastPart.compareDocumentPosition(goals) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Fechar/ })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Nível 2 de 3' })).toBeInTheDocument();
    expect(screen.getByText(ptBR.trail.notPlayableYet)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continuar/ })).not.toBeInTheDocument();
  });

  it('a part done keeps its ✓ and offers "Treinar": a Treino livre of the part, back to the stage', async () => {
    fakeApiRoutes({
      'GET /trail/stages/T2': [
        200,
        {
          stage: 'T2',
          stageNumber: 2,
          state: 'open',
          substages: [
            part(1, 'done', { playable: true }),
            part(2, 'done'),
            part(3, 'open', { playable: true }),
            part(4, 'locked', { playable: true }),
          ],
        },
      ],
    });
    renderAt('/student/trail/T2');
    const train = await screen.findByRole('link', { name: `Treinar: ${ptBR.trail.substages.T2['1']}` });
    expect(train).toHaveAttribute('href', '/student/practice/play?stage=T2&part=T2.1&from=trail');
    expect(train).toHaveTextContent('Treinar');
    // outlined, never orange: "Continuar" stays the main action
    expect(train.className).not.toMatch(/bg-destaque/);
    expect(screen.getByRole('button', { name: /^Continuar: / }).className).toMatch(/bg-destaque/);
    // only parts done with a game the app plays; never an open or closed one
    expect(screen.getAllByRole('link', { name: /^Treinar/ })).toHaveLength(1);
    expect(screen.getAllByText(ptBR.trail.doneMark)).toHaveLength(2);
  });

  it('before any part is done, the goals come before the parts', async () => {
    fakeApiRoutes({
      'GET /trail/stages/T2': [
        200,
        {
          stage: 'T2',
          stageNumber: 2,
          state: 'open',
          substages: [part(1, 'open', { playable: true }), part(2, 'locked')],
        },
      ],
    });
    renderAt('/student/trail/T2');
    const goals = await screen.findByRole('list', { name: 'Nesta etapa você vai treinar:' });
    const firstPart = screen.getByRole('button', { name: /^Continuar: / });
    expect(goals.compareDocumentPosition(firstPart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('"Continuar" opens the card the first time, then the round', async () => {
    fakeApiRoutes({
      'GET /trail/stages/T2': [
        200,
        { stage: 'T2', stageNumber: 2, state: 'open', substages: [part(3, 'open', { hasCard: true, playable: true })] },
      ],
    });
    const router = renderAt('/student/trail/T2');
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar: Toque a nota' }));
    expect(router.state.location.pathname).toBe('/student/trail/part/T2.3');
    expect(await screen.findByRole('heading', { name: 'Cada tecla branca tem um nome' })).toBeInTheDocument();
    expect(screen.getByText('Nesta parte você vai treinar:').parentElement).toHaveTextContent(
      'Nesta parte você vai treinar: Tocar no teclado a nota pedida.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
    expect(router.state.location.pathname).toBe('/student/trail/part/T2.3/play');
    expect(router.state.location.search).toBe('?card=1');
  });

  it('the T4.8 card shows the same melody, from the Dó central, on both clefs', async () => {
    renderAt('/student/trail/part/T4.8');
    expect(await screen.findByRole('heading', { name: 'Ouça nas duas claves' })).toBeInTheDocument();
    for (const clef of ['clave de sol', 'clave de fá'])
      expect(
        screen.getByRole('img', { name: `A melodia Dó, Ré, Mi, Ré na ${clef}, começando no Dó central` }),
      ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar' })).toBeInTheDocument();
  });
});

describe('trail round', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: student as never }));
  const SEED = 77;
  const questions = drawTrebleReadingRound(SEED);
  const SESSION = '22222222-2222-4222-8222-222222222222';
  const round = {
    sessionId: SESSION,
    stage: 'T3',
    substage: 'T3.5',
    game: 'lightning',
    level: 1,
    levels: 1,
    // the old drawing of T3.5 as the trail asks it now: options are names, not notes
    questions: questions.map((q) => publicQuestion({ ...q, kind: 'staff', options: q.options.map((o) => o.letter) })),
  };
  const outcome = (extra: object) => ({
    stage: 'T3',
    substage: 'T3.5',
    level: 1,
    levels: 1,
    goodRounds: 0,
    roundsNeeded: 2,
    passScore: 8,
    nextSubstage: null,
    nextStage: null,
    nextStageReady: false,
    roundsInStage: 1,
    stampEarned: false,
    stageStampEarned: false,
    ...extra,
  });

  let router: ReturnType<typeof renderAt>;

  /** Plays the round answering right on the first `right` questions. */
  async function play(trailOutcome: object | null, right: number) {
    const sent: unknown[] = [];
    fakeApiRoutes({
      'POST /trail/rounds': (body) => {
        sent.push(body);
        return [200, round];
      },
      [`POST /games/sessions/${SESSION}/answers`]: (body) => {
        const { position, optionIndex } = body as { position: number; optionIndex: number };
        const correctIndex = questions[position]!.correctIndex;
        return [
          200,
          {
            isCorrect: optionIndex === correctIndex,
            correctIndex,
            finished: position === 9,
            correctCount: 0,
            ...(position === 9 && trailOutcome ? { trail: trailOutcome } : {}),
          },
        ];
      },
    });
    const user = userEvent.setup();
    router = renderAt('/student/trail/part/T3.5/play');
    await screen.findByRole('heading', { name: 'Que nota é esta?' });
    for (let i = 0; i < 10; i++) {
      const q = questions[i]!;
      await user.keyboard(String((i < right ? q.correctIndex : (q.correctIndex + 1) % 4) + 1));
      await user.click(await screen.findByRole('button', { name: 'Continuar' }));
    }
    return sent;
  }

  it('fewer than 8: "Quase lá!", the level stays and the notes missed most', async () => {
    const sent = await play(outcome({ outcome: 'repeat' }), 6);
    expect(sent).toEqual([{ substage: 'T3.5', cardSeen: false }]);
    expect(await screen.findByRole('heading', { name: 'Quase lá!' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Você acertou 6 de 10. Para passar, são 8.');
    expect(screen.getByText(/Você continua no nível 1/)).toBeInTheDocument();
    expect(screen.getByText(/^Onde você mais errou:/)).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Respostas da rodada' })).getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'Jogar de novo' })).toBeInTheDocument();
  });

  it('a good round on the last level says how many are left', async () => {
    await play(outcome({ outcome: 'goodRound', goodRounds: 1 }), 9);
    expect(await screen.findByRole('heading', { name: 'Mais uma rodada boa!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mais uma rodada' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar à etapa' })).toHaveClass('border-primaria');
    expect(screen.getByText('Falta 1 rodada com 8 ou mais.')).toBeInTheDocument();
    // the last level asks 2 good rounds: its bar in 2 pieces, the first one green
    const bars = screen.getByRole('img', { name: 'Nível 1 de 1, 1 de 2 rodadas boas no último nível' });
    const pieces = bars.querySelectorAll('[data-round]');
    expect([...pieces].map((p) => p.classList.contains('bg-acerto'))).toEqual([true, false]);
    expect(screen.getByText(/^Era .*\. Você respondeu .*\.$/)).toBeInTheDocument();
  });

  it('the stage is done: what it trained, the same goals as at the start, and the next one opened', async () => {
    await play(outcome({ outcome: 'stageDone', goodRounds: 2, nextStage: 'T4', nextStageReady: true }), 10);
    expect(await screen.findByRole('heading', { name: 'Etapa concluída!' })).toBeInTheDocument();
    expect(screen.getByText('T3 · Pauta e clave de sol')).toBeInTheDocument();
    const goals = screen.getByRole('list', { name: 'Nesta etapa você treinou:' });
    expect(
      within(goals)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(Object.values(ptBR.trail.goals.stages.T3));
    expect(screen.getByText('T4 aberta!').parentElement).toHaveTextContent(
      'T4 aberta!Clave de fá e linhas suplementares',
    );
    expect(screen.queryByText(/rodadas na/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar a T4' })).toHaveClass('bg-destaque');
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toBeInTheDocument();
  });

  it('after the last stage there is no next line', async () => {
    await play(outcome({ outcome: 'stageDone', goodRounds: 2 }), 10);
    expect(await screen.findByRole('heading', { name: 'Etapa concluída!' })).toBeInTheDocument();
    expect(screen.queryByText(/aberta!|em breve/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toHaveClass('bg-destaque');
  });

  it('the stage is done: the next one is coming soon', async () => {
    await play(outcome({ outcome: 'stageDone', goodRounds: 2, nextStage: 'T4' }), 10);
    expect(await screen.findByRole('heading', { name: 'Etapa concluída!' })).toBeInTheDocument();
    expect(screen.getByText('A T4 chega em breve.')).toBeInTheDocument();
    // one filled button: the orange one
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toHaveClass('bg-destaque');
    expect(screen.queryByRole('button', { name: /Começar a/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar ao início' })).toBeInTheDocument();
  });

  it('the round that finished the part shows its sticker after the grade', async () => {
    await play(outcome({ outcome: 'substageDone', goodRounds: 2, nextSubstage: 'T3.6', stampEarned: true }), 10);
    expect(await screen.findByRole('heading', { name: 'Parte concluída!' })).toBeInTheDocument();
    // the part is done: every piece green, and nothing left to say
    const done = screen.getByRole('img', { name: 'Nível 1 de 1' });
    expect([...done.querySelectorAll('[data-round]')].every((p) => p.classList.contains('bg-acerto'))).toBe(true);
    const stamp = screen.getByRole('img', { name: /^Figurinha da parte 5, / });
    expect(stamp).toHaveAttribute('data-tier', 'part');
    expect(screen.getByText('Nova figurinha!')).toBeInTheDocument();
    expect(screen.getByText(/^Parte 5 · /)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Figurinha especial/ })).not.toBeInTheDocument();
    // the part that opened names the button
    expect(screen.getByRole('button', { name: 'Continuar: Leia e toque' })).toBeInTheDocument();
    // after the grade, never before it
    expect(screen.getByRole('status').compareDocumentPosition(stamp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('"Continuar: <parte>" opens the part that opened next: its round when it has no card', async () => {
    const sent = await play(outcome({ outcome: 'substageDone', goodRounds: 2, nextSubstage: 'T3.6' }), 10);
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar: Leia e toque' }));
    expect(router.state.location.pathname).toBe('/student/trail/part/T3.6/play');
    // a new round, of the new part
    await waitFor(() => expect(sent).toContainEqual({ substage: 'T3.6', cardSeen: false }));
  });

  it('"Continuar: <parte>" goes through the card of the next part, never seen yet', async () => {
    // a teacher opened the stage from the middle: the part left behind comes next
    await play(outcome({ outcome: 'substageDone', goodRounds: 2, nextSubstage: 'T3.3' }), 10);
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar: A clave de sol' }));
    expect(router.state.location.pathname).toBe('/student/trail/part/T3.3');
  });

  it('a part already finished (another tab) or an answer sent again announce no sticker', async () => {
    await play(outcome({ outcome: 'substageDone', goodRounds: 2, stampEarned: false }), 10);
    expect(await screen.findByRole('heading', { name: 'Parte concluída!' })).toBeInTheDocument();
    expect(screen.queryByText('Nova figurinha!')).not.toBeInTheDocument();
    // no part opened next: the button stays as it was
    expect(screen.getByRole('button', { name: 'Voltar à etapa' })).toBeInTheDocument();
  });

  it('the grade came back without the trail result: the plain result, no sticker', async () => {
    await play(null, 10);
    expect(await screen.findByRole('button', { name: 'Jogar de novo' })).toBeInTheDocument();
    expect(screen.queryByText(/figurinha/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Figurinha/ })).not.toBeInTheDocument();
  });

  it("the last part of the stage: one card with the stage's silver sticker and the part's, under the title", async () => {
    await play(
      outcome({ outcome: 'stageDone', goodRounds: 2, nextStage: 'T4', stampEarned: true, stageStampEarned: true }),
      10,
    );
    const title = await screen.findByRole('heading', { name: 'Etapa concluída!' });
    const medal = screen.getByRole('img', { name: 'Figurinha especial da etapa T3, Pauta e clave de sol' });
    const part = screen.getByRole('img', { name: /^Figurinha da parte 5, / });
    expect(medal).toHaveAttribute('data-tier', 'stage');
    expect(title.compareDocumentPosition(medal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // both in the same card, said once
    expect(medal.closest('[data-earned]')).toBe(part.closest('[data-earned]'));
    expect(screen.getByText('Novas figurinhas!')).toBeInTheDocument();
    expect(screen.queryByText('Nova figurinha!')).not.toBeInTheDocument();
    expect(screen.getByText('Figurinha especial da etapa T3 · Pauta e clave de sol')).toBeInTheDocument();
  });
});

describe('Meu álbum musical', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: student as never }));

  it('the map leads to it', async () => {
    fakeApiRoutes({ 'GET /trail': [200, trail] });
    renderAt('/student/trail');
    expect(await screen.findByRole('link', { name: 'Meu álbum musical' })).toHaveAttribute('href', '/student/stamps');
  });

  it('without stickers: a page for each stage reached, every place empty, and how the first one comes', async () => {
    fakeApiRoutes({ 'GET /trail': [200, trail], 'GET /trail/stamps': [200, { stamps: [], stages: [] }] });
    renderAt('/student/stamps');
    expect(await screen.findByText(ptBR.trail.stamps.empty)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Figurinha/ })).not.toBeInTheDocument();
    const t1 = screen.getByRole('region', { name: 'T1 · O som' });
    expect(within(t1).getAllByRole('img', { name: /^Espaço da figurinha da parte/ })).toHaveLength(7);
    expect(within(t1).getByRole('img', { name: 'Espaço da figurinha especial da etapa T1' })).toBeInTheDocument();
  });

  it('pages only for the stages reached, in trail order; earned stickers with the part and the day, the rest as places', async () => {
    fakeApiRoutes({
      'GET /trail': [200, trail],
      'GET /trail/stamps': [
        200,
        {
          stamps: [
            { stage: 'T1', substage: 'T1.1', earnedOn: '2026-12-10' },
            { stage: 'T2', substage: 'T2.3', earnedOn: '2026-12-12' },
          ],
          stages: [],
        },
      ],
    });
    renderAt('/student/stamps');
    const t2 = await screen.findByRole('region', { name: 'T2 · Notas no teclado' });
    expect(within(t2).getByRole('img', { name: 'Figurinha da parte 3, Toque a nota' })).toBeInTheDocument();
    expect(within(t2).getByText('12 de dezembro')).toBeInTheDocument();
    expect(within(t2).getAllByRole('img', { name: /^Espaço da figurinha da parte/ })).toHaveLength(7);
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('data-album-stage'))).toEqual(['T1', 'T2']);
    // the locked T3 and the stages not built have no page: nothing that cannot be earned now
    expect(screen.queryByRole('region', { name: /^T3 · / })).not.toBeInTheDocument();
    expect(screen.getByText(ptBR.trail.stamps.more)).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /^Figurinha da parte/ })).toHaveLength(2);
    // no count, no percentage, no comparison
    expect(screen.queryByText(/%|faltam|de \d+|ranking|colegas/i)).not.toBeInTheDocument();
  });

  it('a stage done: its silver sticker at the top of its page, with the day', async () => {
    fakeApiRoutes({
      'GET /trail': [200, trail],
      'GET /trail/stamps': [
        200,
        {
          stamps: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ stage: 'T1', substage: `T1.${n}`, earnedOn: '2026-12-10' })),
          stages: [{ stage: 'T1', earnedOn: '2026-12-11' }],
        },
      ],
    });
    renderAt('/student/stamps');
    const t1 = await screen.findByRole('region', { name: 'T1 · O som' });
    const medal = within(t1).getByRole('img', { name: 'Figurinha especial da etapa T1, O som' });
    expect(medal).toHaveAttribute('data-tier', 'stage');
    expect(within(t1).getByText('Figurinha especial da etapa T1 · 11 de dezembro')).toBeInTheDocument();
    expect(within(t1).queryByRole('img', { name: /^Espaço/ })).not.toBeInTheDocument();
    // T2 is open: its special place still waits
    const t2 = screen.getByRole('region', { name: 'T2 · Notas no teclado' });
    expect(within(t2).getByRole('img', { name: 'Espaço da figurinha especial da etapa T2' })).toBeInTheDocument();
  });
});
