import { ptBR } from '@clube/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Inicio } from './Inicio';

describe('tela inicial', () => {
  it('mostra os caminhos de aluno e de professor, com textos da tradução', () => {
    render(<Inicio />);
    expect(screen.getByRole('button', { name: ptBR.inicio.souAluno })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ptBR.inicio.souProfessor })).toBeInTheDocument();
    expect(screen.getByText(ptBR.inicio.chamada)).toBeInTheDocument();
  });
});
