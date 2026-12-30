import { drawTrailRound, publicQuestion } from '@clube/games';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { settings } from '../settings/settings';
import { fakeApiRoutes, renderAt, teacherUser } from '../testing/render';

vi.mock('../audio/sounds', () => ({
  isSoundOn: () => settings.get().soundOn,
  playSound: vi.fn(async () => {}),
  preloadSounds: vi.fn(async () => {}),
  stopSounds: vi.fn(),
  holdSounds: vi.fn(),
  loadInstrument: vi.fn(async () => ({})),
}));

const student = { ...teacherUser, id: 's1', kind: 'student' as const, name: null, nickname: 'Lia', email: null };
const card = (substage: string, level: number) => {
  const q = publicQuestion(drawTrailRound(substage, level, 3)[0]!);
  if (q.kind === 'listen') return { kind: q.kind, index: 0, ask: q.prompt, sounds: q.sounds, answers: [] };
  if (q.kind !== 'name') throw new Error('listen or name');
  const options = q.options.map((letter) => ({ letter, accidental: 0 }));
  return { kind: q.kind, index: 0, stimulus: q.stimulus, options };
};
const error = (id: string, substage: string, level: number | null) => ({
  id,
  stage: substage.slice(0, 2),
  substage,
  source: 'trail',
  question: card(substage, level ?? 1),
  rightAnswer: { optionIndex: 0 },
  lastAnswer: { optionIndex: 1 },
  misses: 1,
  hits: 0,
  level,
  pair: null,
});

describe('Configurações', () => {
  beforeEach(() => {
    session.set({ accessToken: 'token', user: student });
    localStorage.setItem('clube.volumeChecked', '1');
  });
  afterEach(() => settings.change({ theme: 'auto', soundOn: true }));

  it('opens from the gear, changes theme and sound, and goes back', async () => {
    let account: object = student;
    fakeApiRoutes({ 'PATCH /users/me/settings': (body) => [200, (account = { ...account, ...(body as object) })] });
    const user = userEvent.setup();
    const router = renderAt('/student/review');
    await user.click(await screen.findByRole('link', { name: 'Configurações' }));
    expect(screen.getByRole('heading', { name: 'Configurações' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument();

    const themes = within(screen.getByRole('radiogroup', { name: 'Aparência' }));
    expect(themes.getByRole('radio', { name: 'Automático' })).toBeChecked();
    await user.click(themes.getByRole('radio', { name: 'Escuro' }));
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro');

    const sound = screen.getByRole('switch', { name: 'Som do app' });
    expect(sound).toBeChecked();
    await user.click(sound);
    expect(sound).not.toBeChecked();
    expect(settings.get().soundOn).toBe(false);

    await user.click(screen.getByRole('link', { name: 'Voltar' }));
    expect(router.state.location.pathname).toBe('/student/review');
  });

  it('says when the account did not get the change', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    const user = userEvent.setup();
    renderAt('/settings');
    await user.click(screen.getByRole('radio', { name: 'Claro' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Por enquanto, vale só neste aparelho.');
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro');
  });

  it('sound off: Ouça e responda does not open the round until the sound is on', async () => {
    settings.change({ soundOn: false });
    const opened = vi.fn(() => [500, {}] as [number, unknown]);
    fakeApiRoutes({ 'POST /trail/rounds': opened, 'PATCH /users/me/settings': [200, { ...student, soundOn: true }] });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2/play');
    expect(screen.getByRole('heading', { name: 'Este jogo precisa de som.' })).toBeInTheDocument();
    expect(opened).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Ligar o som' }));
    await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(settings.get().soundOn).toBe(true);
  });

  it('sound off: "Ouvir" says so, and turns it on', async () => {
    settings.change({ soundOn: false });
    const user = userEvent.setup();
    renderAt('/student/trail/part/T1.2');
    await user.click(await screen.findByRole('button', { name: 'Grave' }));
    const notice = screen.getByRole('alert');
    expect(notice).toHaveTextContent('O som está desligado.');
    await user.click(within(notice).getByRole('button', { name: 'Ligar o som' }));
    expect(settings.get().soundOn).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('Revisão with the sound off', () => {
    const serve = (items: object[]) => {
      const sent: unknown[] = [];
      fakeApiRoutes({
        'GET /review': [200, { items }],
        'POST /review/rounds': (body) => {
          sent.push(body);
          return [500, {}];
        },
      });
      return sent;
    };

    it('asks the other errors and says how many wait for the sound', async () => {
      settings.change({ soundOn: false });
      const sent = serve([error('a', 'T1.2', 1), error('b', 'T1.3', 1), error('c', 'T2.5', null)]);
      const user = userEvent.setup();
      renderAt('/student/review');
      expect(await screen.findByText('2 erros de som esperam o som ligado.')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: '3 erros para treinar' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Revisar 1' }));
      await vi.waitFor(() => expect(sent).toEqual([{ withoutSound: true }]));
    });

    it('with only sound errors, asks for the sound and does not start', async () => {
      settings.change({ soundOn: false });
      const sent = serve([error('a', 'T1.2', 1)]);
      const user = userEvent.setup();
      renderAt('/student/review');
      await user.click(await screen.findByRole('button', { name: 'Revisar 1' }));
      expect(await screen.findByRole('heading', { name: 'Este jogo precisa de som.' })).toBeInTheDocument();
      expect(sent).toEqual([]);
    });
  });
});
