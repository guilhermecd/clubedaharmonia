import { ptBR } from '@clube/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Home } from './Home';

describe('home screen', () => {
  it('shows the student and teacher entrances, with texts from the translation', () => {
    render(<Home />);
    expect(screen.getByRole('button', { name: ptBR.home.studentButton })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ptBR.home.teacherButton })).toBeInTheDocument();
    expect(screen.getByText(ptBR.home.tagline)).toBeInTheDocument();
  });
});
