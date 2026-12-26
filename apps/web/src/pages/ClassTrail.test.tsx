import { TRAIL } from '@clube/games';
import { ptBR } from '@clube/i18n';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { AVAILABILITY, fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

const CLASS = 'c1';
const T = ptBR.teaching.trail;
const PATH = `/teacher/classrooms/${CLASS}/trail`;
const RELEASE = `PUT /classrooms/${CLASS}/trail/released`;
const counts = { doneCount: 5, inProgressCount: 1, notStartedCount: 0 };
const partsOf = (stage: string) => TRAIL.find((s) => s.id === stage)!.substages.map((p) => p.id);
const allParts = ['T1', 'T2', 'T3', 'T4'].flatMap(partsOf);

/** An API that remembers what is released, like the real one. */
function fakeTrail(initial: string[], answer?: () => [number, unknown]) {
  const released = new Set(initial);
  const fetchMock = fakeApiRoutes({
    [`GET /classrooms/${CLASS}`]: [200, { id: CLASS, name: 'Teoria 1', inviteCode: 'ABC234' }],
    [`GET /classrooms/${CLASS}/trail`]: () => [
      200,
      {
        stages: TRAIL.map((s) => ({
          stage: s.id,
          ...counts,
          parts: s.substages.map((p) => ({
            substage: p.id,
            ready: p.assetsReady,
            released: released.has(p.id),
            ...counts,
          })),
        })),
        students: [],
      },
    ],
    [RELEASE]: (body: unknown) => {
      if (answer) return answer();
      const b = body as { substages: string[]; released: boolean };
      for (const id of b.substages) {
        if (b.released) released.add(id);
        else released.delete(id);
      }
      return [200, { substages: [...released] }];
    },
  });
  const sent = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([, init]) => JSON.parse(String(init?.body)) as { substages: string[]; released: boolean });
  return { sent, released };
}
const box = (name: string) =>
  screen.getByRole<HTMLInputElement>('checkbox', { name: `Liberar ${name} para a turma toda` });
const stateOf = (name: string) => (box(name).indeterminate ? 'mixed' : box(name).checked);

describe('Trilha da turma: checked is released', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser }));
  afterEach(() => vi.useRealTimers());

  it('a part sends that part, a stage all of its parts, the trail every ready part', async () => {
    const { sent } = fakeTrail([]);
    const user = userEvent.setup();
    renderAt(`${PATH}?stage=T2`);
    await user.click(await screen.findByRole('checkbox', { name: 'Liberar T2.3 para a turma toda' }));
    expect(box('T2.3')).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('T2.3 liberada para a turma toda.');
    expect([stateOf('T2'), stateOf('Trilha 1'), stateOf('T1')]).toEqual(['mixed', 'mixed', false]);

    // a dash releases everything
    await user.click(box('T2'));
    expect([stateOf('T2'), stateOf('T2.8'), stateOf('Trilha 1')]).toEqual([true, true, 'mixed']);
    await user.click(box('Trilha 1'));
    expect([stateOf('T1'), stateOf('T3'), stateOf('Trilha 1')]).toEqual([true, true, true]);
    expect(screen.getByText('12 etapas · 4 liberadas')).toBeInTheDocument();
    await user.click(box('T2'));
    expect([stateOf('T2'), stateOf('T2.3'), stateOf('Trilha 1')]).toEqual([false, false, 'mixed']);
    expect(screen.getByRole('status')).toHaveTextContent('T2 fechada para a turma.');
    await waitFor(() =>
      expect(sent()).toEqual([
        { substages: ['T2.3'], released: true },
        { substages: partsOf('T2'), released: true },
        { substages: allParts, released: true },
        { substages: partsOf('T2'), released: false },
      ]),
    );
  });

  it('opening a stage shows what the class trains in it, before the parts', async () => {
    fakeTrail([]);
    const user = userEvent.setup();
    renderAt(PATH);
    await user.click(await screen.findByRole('button', { name: 'T3 · Pauta e clave de sol' }));
    const goals = screen.getByRole('list', { name: T.classGoalsTitle });
    expect(
      within(goals)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(Object.values(ptBR.trail.goals.stages.T3));
    const firstPart = screen.getByRole('rowheader', { name: /^T3\.1 / });
    expect(goals.compareDocumentPosition(firstPart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // the official objectives stay in the sheets
    expect(screen.queryByText(/T3-O\d/)).not.toBeInTheDocument();
  });

  it('Desfazer goes back to exactly what was released before', async () => {
    const { sent, released } = fakeTrail(['T2.1', 'T2.5']);
    const user = userEvent.setup();
    renderAt(`${PATH}?stage=T2`);
    await user.click(await screen.findByRole('checkbox', { name: 'Liberar T2 para a turma toda' }));
    await user.click(screen.getByRole('button', { name: T.undo }));
    expect(partsOf('T2').filter((p) => box(p).checked)).toEqual(['T2.1', 'T2.5']);
    expect(stateOf('T2')).toBe('mixed');
    expect(screen.queryByRole('button', { name: T.undo })).not.toBeInTheDocument();
    await waitFor(() => expect(sent()).toHaveLength(2));
    await waitFor(() => expect([...released].sort()).toEqual(['T2.1', 'T2.5']));
  });

  it('an error of the API puts the box back and says so', async () => {
    fakeTrail(['T2.1'], () => [500, {}]);
    const user = userEvent.setup();
    renderAt(`${PATH}?stage=T2`);
    await user.click(await screen.findByRole('checkbox', { name: 'Liberar T2 para a turma toda' }));
    expect(await screen.findByText(T.releaseError)).toBeInTheDocument();
    expect(partsOf('T2').filter((p) => box(p).checked)).toEqual(['T2.1']);
    expect(screen.queryByRole('button', { name: T.undo })).not.toBeInTheDocument();
  });

  it('the notice leaves after 5 seconds', async () => {
    fakeTrail([]);
    renderAt(PATH);
    await screen.findByRole('checkbox', { name: 'Liberar T1 para a turma toda' });
    vi.useFakeTimers();
    act(() => box('T1').click());
    act(() => void vi.advanceTimersByTime(4900));
    expect(screen.getByRole('button', { name: T.undo })).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.queryByRole('button', { name: T.undo })).not.toBeInTheDocument();
  });

  it('only the first trail is open; what does not exist yet cannot be released', async () => {
    fakeTrail([]);
    const user = userEvent.setup();
    renderAt(PATH);
    const table = within(await screen.findByRole('table', { name: 'Trilha 1 · Teoria elementar' }));
    expect(table.getAllByRole('rowheader')).toHaveLength(12);
    expect(table.getAllByRole('img', { name: '5 concluíram, 1 fazendo, 0 não começaram' })).toHaveLength(4);
    expect(box('T4')).toBeEnabled();
    expect(box('T5')).toBeDisabled();
    for (const n of [2, 3, 4]) expect(box(`Trilha ${n}`)).toBeDisabled();
    const second = screen.getByRole('button', { name: /Trilha 2 · Vocabulário harmônico/ });
    expect(second).toHaveAttribute('aria-expanded', 'false');
    await user.click(second);
    expect(screen.getByText(ptBR.trails.noStages)).toBeInTheDocument();
  });
});

describe('Trilhas: to consult and to try', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser }));

  it('shows the stages and parts of the app, with nothing to release', async () => {
    fakeApiRoutes({ 'GET /classrooms': [200, []] });
    const user = userEvent.setup();
    renderAt('/teacher/trails');
    expect(await screen.findByRole('heading', { level: 1, name: ptBR.trails.title })).toBeInTheDocument();
    expect(await screen.findByText('12 etapas · 4 prontas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'T2 · Notas no teclado' }));
    expect(screen.getAllByRole('rowheader', { name: /^T2\.\d / })).toHaveLength(8);
    expect(screen.getAllByRole('link', { name: /^Experimentar a T2\.\d$/ })).toHaveLength(8);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('in homologação (the API opens every built stage), T5 is ready to try like the others', async () => {
    fakeApiRoutes({ 'GET /classrooms': [200, []], [AVAILABILITY]: [200, { stages: ['T1', 'T2', 'T3', 'T4', 'T5'] }] });
    const user = userEvent.setup();
    renderAt('/teacher/trails');
    expect(await screen.findByText('12 etapas · 5 prontas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'T5 · Figuras e pausas' }));
    expect(screen.getAllByRole('link', { name: /^Experimentar a T5\.\d$/ })).toHaveLength(8);
  });

  it('in production (T5 not authorized), T5 is "em breve", with nothing to try', async () => {
    fakeApiRoutes({ 'GET /classrooms': [200, []] });
    renderAt('/teacher/trails');
    expect(await screen.findByText('12 etapas · 4 prontas')).toBeInTheDocument();
    // like T6: no part to open, nothing to try
    expect(screen.queryByRole('button', { name: 'T5 · Figuras e pausas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Experimentar a T5/ })).not.toBeInTheDocument();
  });
});
