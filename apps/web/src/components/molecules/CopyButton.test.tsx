import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyIconButton } from './CopyButton';

describe('CopyIconButton', () => {
  afterEach(() => vi.useRealTimers());

  it('copies the code and says "Copiado" for 2 seconds', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<CopyIconButton text="MI4K7P" label="Copiar o código MI4K7P" copiedLabel="Copiado" />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copiar o código MI4K7P' })));
    expect(writeText).toHaveBeenCalledWith('MI4K7P');
    expect(screen.getByRole('status')).toHaveTextContent('Copiado');
    act(() => void vi.advanceTimersByTime(1900));
    expect(screen.getByRole('status')).toHaveTextContent('Copiado');
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
