import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { RoundBar } from './RoundBar';

describe('RoundBar', () => {
  it('shows one segment per question: right, wrong, current and future', () => {
    render(<RoundBar results={['correct', 'correct', 'wrong']} current={3} total={10} onExit={() => {}} />);
    const bar = screen.getByRole('progressbar', { name: 'Pergunta 4 de 10' });
    const kinds = [...bar.querySelectorAll('[data-segment]')].map((s) => s.getAttribute('data-segment'));
    expect(kinds).toEqual(['correct', 'correct', 'wrong', 'current', ...Array(6).fill('future')]);
    expect(screen.getByText('4/10')).toBeInTheDocument();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('has an exit button and an optional timer', async () => {
    const onExit = vi.fn();
    render(<RoundBar results={[]} current={0} total={10} onExit={onExit} timer={{ fraction: 0.2, urgent: true }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sair da rodada' }));
    expect(onExit).toHaveBeenCalled();
    expect(screen.getByRole('timer')).toBeInTheDocument();
  });
});
