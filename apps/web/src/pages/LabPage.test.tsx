import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../auth/session';
import { renderAt, teacherUser } from '../testing/render';

const { stopSounds } = vi.hoisted(() => ({ stopSounds: vi.fn() }));
vi.mock('../lab/enabled', async (original) => ({ ...(await original<object>()), LAB_ENABLED: true }));
vi.mock('../audio/sounds', async (original) => ({ ...(await original<object>()), stopSounds }));

const tab = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const title = () => screen.getByRole('heading', { level: 2 }).textContent;

describe('the tabs of the Laboratório', () => {
  beforeEach(() => session.set({ accessToken: 'token', user: teacherUser }));
  afterEach(() => session.clear());

  it('each keeps what was built while another is open, the comparison of a mode too', async () => {
    renderAt('/lab');
    await screen.findByRole('heading', { name: 'Teclado livre' });
    press('Um acorde');

    tab('Escalas');
    press('Ré');
    tab('Modos gregos');
    press('Dórico');
    expect(title()).toBe('Ré dórico');
    press('Comparar com Dó maior');
    expect(title()).toBe('Dó maior');

    tab('Intervalos');
    press('5ª justa, Sol');
    expect(title()).toBe('5ª justa');

    tab('Teclado');
    expect(screen.getByRole('status')).toHaveTextContent('3 de 6 notas marcadas');
    tab('Escalas');
    expect(title()).toBe('Dó maior');
    press('Voltar para Ré dórico');
    expect(title()).toBe('Ré dórico');
    expect(screen.getByRole('button', { name: 'Comparar com Dó maior' })).toBeInTheDocument();
    tab('Intervalos');
    expect(title()).toBe('5ª justa');
  });

  it('"Limpar" only touches the tab that is open', async () => {
    renderAt('/lab/scales');
    await screen.findByRole('heading', { name: 'Dó maior' });
    press('Sol');
    tab('Intervalos');
    press('Sol');
    press('Limpar e começar de novo');
    expect(screen.getByText('Dó até Mi: 4 semitons')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar e começar de novo' })).toBeDisabled();
    tab('Escalas');
    expect(title()).toBe('Sol maior');
  });

  it('a tab has an address, in place of the one before; the sound stops, and the names of the keys are shared', async () => {
    const router = renderAt('/lab/keyboard');
    await screen.findByRole('heading', { name: 'Teclado livre' });
    fireEvent.click(screen.getByLabelText('Mostrar os nomes nas teclas'));
    stopSounds.mockClear();
    tab('Escalas');
    expect(stopSounds).toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/lab/scales');
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.getByLabelText('Mostrar os nomes nas teclas')).not.toBeChecked();
  });

  it('a less usual scale answers the tap: it says why and leads to the other', async () => {
    renderAt('/lab/scales');
    await screen.findByRole('heading', { name: 'Dó maior' });
    press('Ré');
    const sharp = screen.getByRole('button', { name: 'Ré♯ maior, grafia menos usual' });
    expect(sharp).toBeEnabled();
    fireEvent.click(sharp);
    expect(title()).toBe('Ré maior');
    expect(screen.getByText(/^Ré♯ maior teria 2 dobrados sustenidos: Fá× e Dó×\./)).toBeInTheDocument();
    press('Ver Mi♭ maior');
    expect(title()).toBe('Mi♭ maior');
    expect(screen.queryByText(/dobrados sustenidos/)).not.toBeInTheDocument();
  });

  it('an interval that needs three signs is unavailable, with no note under it', async () => {
    renderAt('/lab/intervals');
    await screen.findByRole('heading', { name: '3ª maior' });
    press('Dó');
    press('♭ Bemol');
    tab('Aum. e dim.');
    const off = screen.getByRole('button', { name: '2ª diminuta, indisponível' });
    expect(off).toBeDisabled();
    expect(off).toHaveTextContent('2d–');
    await act(async () => {});
  });
});
