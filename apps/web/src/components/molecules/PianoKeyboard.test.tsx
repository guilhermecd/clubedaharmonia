import { parsePitchedNote } from '@clube/theory';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { PianoKeyboard } from './PianoKeyboard';

const view = { first: parsePitchedNote('E4'), whiteKeys: 8, labels: false, lit: [] };

describe('PianoKeyboard: the bigger area of each group of black keys (T2 v2.0)', () => {
  it('one area above each whole group, none telling the answer; a tap is the group', async () => {
    const onTap = vi.fn();
    render(<PianoKeyboard view={view} onTap={onTap} noteName={() => ''} groupAreas />);
    const areas = screen.getAllByRole('button', { name: /^Grupo de pretas \d$/ });
    // Mi4–Mi5: the group of 3 (Fá♯4) and the group of 2 (Dó♯5), from the left
    expect(areas.map((a) => a.getAttribute('data-group-area'))).toEqual(['66', '73']);
    await userEvent.click(areas[1]!);
    expect(onTap).toHaveBeenCalledWith(73);
    // the keys are still there, white and black
    expect(screen.getAllByRole('button', { name: /^Tecla branca/ })).toHaveLength(8);
  });

  it('without it (1.0 and the other questions), no area', () => {
    render(<PianoKeyboard view={view} onTap={vi.fn()} noteName={() => ''} />);
    expect(screen.queryAllByRole('button', { name: /^Grupo de pretas/ })).toHaveLength(0);
  });

  it('after the answer, the areas cannot be tapped', () => {
    render(<PianoKeyboard view={view} onTap={vi.fn()} noteName={() => ''} groupAreas disabled />);
    for (const area of screen.getAllByRole('button', { name: /^Grupo de pretas/ })) expect(area).toBeDisabled();
  });
});
