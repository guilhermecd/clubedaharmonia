import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { CreateButton } from './CreateButton';

it('with `to`, is a link to the screen that creates', () => {
  render(<CreateButton to="/teacher/classrooms/new">Nova turma</CreateButton>, { wrapper: MemoryRouter });
  expect(screen.getByRole('link', { name: 'Nova turma' })).toHaveAttribute('href', '/teacher/classrooms/new');
});

it('with `onClick`, is a button', async () => {
  const create = vi.fn();
  render(<CreateButton onClick={create}>Nova turma</CreateButton>);
  await userEvent.click(screen.getByRole('button', { name: 'Nova turma' }));
  expect(create).toHaveBeenCalledOnce();
});
