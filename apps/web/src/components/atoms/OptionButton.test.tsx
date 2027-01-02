import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OptionButton } from './OptionButton';

describe('OptionButton', () => {
  it('a muted option still answers, and a disabled one does not', () => {
    const onClick = vi.fn();
    render(
      <>
        <OptionButton selected={false} onClick={onClick} muted>
          Maior
        </OptionButton>
        <OptionButton selected={false} onClick={onClick} disabled>
          9m
        </OptionButton>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Maior' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '9m' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('the second line is seen, and the label is what is read', () => {
    render(
      <OptionButton selected onClick={() => {}} detail="Mi" label="3ª maior: Mi">
        3M
      </OptionButton>,
    );
    const button = screen.getByRole('button', { name: '3ª maior: Mi', pressed: true });
    expect(button).toHaveTextContent('3MMi');
  });
});
