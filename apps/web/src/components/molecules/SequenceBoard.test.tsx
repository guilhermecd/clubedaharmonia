import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { useSequenceBoard } from './SequenceBoard';

function Board(props: { answer?: string[]; onReady?: (order: number[]) => void }) {
  const board = useSequenceBoard({
    cards: ['Dó', 'Si', 'Ré', 'Sol'],
    places: 3,
    fixed: 'Lá',
    answer: props.answer,
    onReady: props.onReady ?? (() => undefined),
  });
  return (
    <>
      {board.places}
      {board.cards}
    </>
  );
}

describe('SequenceBoard with a given first name (T2 v2.0, V5)', () => {
  it('the given name is in the first place, cannot be taken out, and the cards fill the others', async () => {
    const onReady = vi.fn();
    render(<Board onReady={onReady} />);
    expect(screen.getByText('1ª casa: Lá, já no lugar')).toBeInTheDocument();
    // the places to fill are the 2nd to the 4th
    expect(screen.getByText('2ª casa, vazia')).toBeInTheDocument();
    for (const name of ['Si', 'Dó', 'Ré']) await userEvent.click(screen.getByRole('button', { name }));
    // a card put can be taken back before "Pronto"
    await userEvent.click(screen.getByRole('button', { name: '4ª casa: Ré. Toque para tirar.' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sol' }));
    await userEvent.click(screen.getByRole('button', { name: 'Pronto' }));
    expect(onReady).toHaveBeenCalledWith([1, 0, 3]);
  });

  it('after the answer, the given place has neither ✓ nor ✗', () => {
    render(<Board answer={['Si', 'Dó', 'Ré']} />);
    const places = screen.getAllByRole('listitem');
    expect(places[0]).not.toHaveAttribute('data-result');
    expect(places.slice(1).map((p) => p.getAttribute('data-result'))).toEqual(['wrong', 'wrong', 'wrong']);
  });
});
