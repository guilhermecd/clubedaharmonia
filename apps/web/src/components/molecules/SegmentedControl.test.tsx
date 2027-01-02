import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl';

const OPTIONS = [
  { value: 'a', label: 'Teclado' },
  { value: 'b', label: 'Intervalos' },
];

describe('SegmentedControl', () => {
  it('equal columns unless asked to follow the text, and the choice works the same', () => {
    for (const fitText of [false, true]) {
      const onChange = vi.fn();
      const { unmount } = render(
        <SegmentedControl options={OPTIONS} value="a" onChange={onChange} label="Abas" fitText={fitText} />,
      );
      expect(screen.getByRole('radiogroup', { name: 'Abas' }).classList.contains('auto-cols-fr')).toBe(!fitText);
      expect(screen.getByRole('radio', { name: 'Teclado' })).toBeChecked();
      fireEvent.click(screen.getByRole('radio', { name: 'Intervalos' }));
      expect(onChange).toHaveBeenCalledWith('b');
      unmount();
    }
  });
});
