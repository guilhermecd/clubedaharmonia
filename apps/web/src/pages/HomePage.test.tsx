import { ptBR } from '@clube/i18n';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderAt } from '../testing/render';

describe('home page', () => {
  it('shows the student and teacher entrances', () => {
    renderAt('/');
    expect(screen.getByRole('button', { name: ptBR.home.studentButton })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ptBR.home.teacherButton })).toBeInTheDocument();
    expect(screen.getByText(ptBR.home.tagline)).toBeInTheDocument();
  });

  it('takes the student to the class access screen', async () => {
    const router = renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: ptBR.home.studentButton }));
    expect(router.state.location.pathname).toBe('/student/access');
  });
});
