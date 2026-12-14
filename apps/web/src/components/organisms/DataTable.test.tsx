import { screen, within } from '@testing-library/react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { type Column, DataTable } from './DataTable';

interface Item {
  id: string;
  name: string;
  size: number;
  at: string;
}
const items: Item[] = [
  { id: 'a', name: 'Turma 10', size: 3, at: '2026-10-05' },
  { id: 'b', name: 'Árvore', size: 12, at: '2026-12-01' },
  { id: 'c', name: 'Turma 2', size: 9, at: '2026-11-20' },
  { id: 'd', name: 'baixo', size: 9, at: '2026-03-02' },
];
const press = vi.fn();
const columns: Column<Item>[] = [
  { id: 'name', header: 'Nome', cell: (i) => i.name, sortValue: (i) => i.name, primary: true },
  { id: 'size', header: 'Alunos', cell: (i) => i.size, sortValue: (i) => i.size, align: 'right' },
  { id: 'at', header: 'Criada em', cell: (i) => i.at, sortValue: (i) => new Date(i.at), hideOnMobile: true },
  {
    id: 'act',
    header: 'Ação',
    hideHeader: true,
    cell: (i) => <button onClick={() => press(i.id)}>Copiar {i.id}</button>,
  },
];

const Place = () => <output data-testid="place">{useLocation().pathname}</output>;
function show(rows: Item[] = items, linked = false) {
  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <DataTable
                rows={rows}
                columns={columns}
                getRowId={(i) => i.id}
                defaultSort={{ by: 'at', dir: 'desc' }}
                {...(linked ? { rowHref: (i: Item) => `/items/${i.id}` } : {})}
                empty={<p>Nada aqui</p>}
                caption="Itens"
              />
              <Place />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}
const names = () => screen.getAllByRole('rowheader').map((h) => h.textContent);
const header = (name: string) => screen.getByRole('columnheader', { name });
const sortBy = (name: string) => userEvent.click(within(header(name)).getByRole('button'));

describe('DataTable', () => {
  it('starts by the date, newest first, and says so in aria-sort', () => {
    show();
    expect(screen.getByRole('table', { name: 'Itens' })).toBeInTheDocument();
    expect(names()).toEqual(['Árvore', 'Turma 2', 'Turma 10', 'baixo']);
    expect(header('Criada em')).toHaveAttribute('aria-sort', 'descending');
    expect(header('Nome')).not.toHaveAttribute('aria-sort');
  });

  it('a click on the header inverts the order', async () => {
    show();
    await sortBy('Criada em');
    expect(names()).toEqual(['baixo', 'Turma 10', 'Turma 2', 'Árvore']);
    expect(header('Criada em')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('names go from A to Z (accents, capitals and numbers as people read them); numbers, from the largest', async () => {
    show();
    await sortBy('Nome');
    expect(names()).toEqual(['Árvore', 'baixo', 'Turma 2', 'Turma 10']);
    expect(header('Nome')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('Criada em')).not.toHaveAttribute('aria-sort');
    await sortBy('Nome');
    expect(names()).toEqual(['Turma 10', 'Turma 2', 'baixo', 'Árvore']);

    await sortBy('Alunos');
    expect(names()[0]).toBe('Árvore'); // 12
    expect(names().at(-1)).toBe('Turma 10'); // 3
  });

  it('a column with no sortValue has no button in its header', () => {
    show();
    expect(within(header('Ação')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('with no rows, shows `empty` in place of the table', () => {
    show([]);
    expect(screen.getByText('Nada aqui')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('rowHref: the whole row leads there, but not its buttons', async () => {
    show(items, true);
    expect(screen.getByRole('link', { name: 'Turma 2' })).toHaveAttribute('href', '/items/c');
    await userEvent.click(screen.getByRole('button', { name: 'Copiar c' }));
    expect(press).toHaveBeenCalledWith('c');
    expect(screen.getByTestId('place')).toHaveTextContent('/');
    expect(screen.getByTestId('place')).not.toHaveTextContent('items');
    await userEvent.click(screen.getByText('2026-11-20'));
    expect(screen.getByTestId('place')).toHaveTextContent('/items/c');
  });

  it('up to 700px, each row is a card with its labels, in the same order', () => {
    const wide = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...wide(query),
      matches: query === '(max-width: 700px)',
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as never;
    try {
      show();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      const cards = within(screen.getByRole('list', { name: 'Itens' })).getAllByRole('listitem');
      expect(cards).toHaveLength(4);
      expect(cards[0]).toHaveTextContent(/^Árvore.*Alunos:12/);
      expect(cards[0]).not.toHaveTextContent('Criada em'); // hideOnMobile
    } finally {
      window.matchMedia = wide;
    }
  });
});
