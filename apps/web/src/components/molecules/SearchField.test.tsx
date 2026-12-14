import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SearchField } from './SearchField';
import { matchesSearch } from './matches-search';

describe('matchesSearch', () => {
  it.each([
    ['João', 'joao'],
    ['Musicalização A', 'musicalizacao'],
    ['violao', 'VIOLÃO'],
    ['MI4K7P', 'mi4'],
    ['Teoria 1 · sábado 9h', '  Sabado '],
    ['Coral', ''],
  ])('%s is found by "%s"', (text, search) => expect(matchesSearch(text, search)).toBe(true));

  it('does not find what is not there', () => {
    expect(matchesSearch('Coral infantil', 'teoria')).toBe(false);
  });
});

describe('SearchField', () => {
  function Screen() {
    const [q, setQ] = useState('');
    return (
      <SearchField value={q} onChange={setQ} label="Buscar turma" placeholder="Nome" count={`${q.length} letras`} />
    );
  }
  const field = () => screen.getByRole('searchbox', { name: 'Buscar turma' });
  const clear = () => screen.queryByRole('button', { name: 'Limpar a busca' });

  it('the X shows only with a text, clears it and gives the focus back', async () => {
    render(<Screen />);
    expect(clear()).not.toBeInTheDocument();
    await userEvent.type(field(), 'joao');
    expect(screen.getByRole('status')).toHaveTextContent('4 letras');
    await userEvent.click(clear()!);
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
    expect(clear()).not.toBeInTheDocument();
  });

  it('Esc clears it too', async () => {
    render(<Screen />);
    await userEvent.type(field(), 'joao{Escape}');
    expect(field()).toHaveValue('');
  });
});
