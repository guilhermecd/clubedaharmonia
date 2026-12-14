import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ptBR } from '@clube/i18n';
import { renderAt } from '../testing/render';
import { session } from './session';

describe('protected screens', () => {
  it('send visitors who are not logged in to the home screen', async () => {
    const router = renderAt('/teacher');
    expect(await screen.findByText(ptBR.home.tagline)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('do not let a student into the teacher area', async () => {
    session.set({
      accessToken: 'token',
      user: {
        id: 's1',
        kind: 'student',
        nickname: 'Lia',
        name: null,
        email: null,
        instrument: null,
        noteNaming: 'solfege',
        chordStyle: 'brazilian',
        colorblindMode: false,
        theme: 'auto',
        soundOn: true,
      },
    });
    const router = renderAt('/teacher');
    await screen.findByText(ptBR.home.tagline);
    expect(router.state.location.pathname).toBe('/');
  });
});
