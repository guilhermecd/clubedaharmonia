import { parsePitchedNote } from '@clube/theory';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { PianoKeyboard } from './PianoKeyboard';

const view = { first: parsePitchedNote('E4'), whiteKeys: 8, labels: false, lit: [] };

/** The same object in every render: another one is another keyboard, back at its start. */
const FOLLOWED = parsePitchedNote('C4');

describe('PianoKeyboard: what the Laboratório adds', () => {
  const lab = { view: { ...view, first: parsePitchedNote('C4') }, noteName: () => '', onTap: () => undefined };
  const key = (midi: number) => document.querySelector(`button[data-midi="${midi}"]`)!;

  it('a dot or degrees inside white and black keys, two on a key that is two notes', () => {
    render(
      <PianoKeyboard
        {...lab}
        keyInfo={{
          60: { kind: 'degrees', degrees: ['1', '2'] },
          61: { kind: 'dot' },
          63: { kind: 'degrees', degrees: ['♭3'], outlined: true },
        }}
      />,
    );
    expect([...key(60).querySelectorAll('[data-key-degrees] > span')].map((s) => s.textContent)).toEqual(['1', '2']);
    expect(key(61).querySelector('[data-key-dot]')).toBeInTheDocument();
    expect(key(63)).toHaveTextContent('♭3');
    expect(key(63)).toHaveClass('ring-destaque');
    expect(key(60)).not.toHaveClass('ring-destaque');
    expect(key(62)).toBeEmptyDOMElement();
  });

  it('a key sounding is lit over its mark, which stays told', () => {
    const marks = { 60: 'chosen', 62: 'chosen' } as const;
    const { rerender } = render(<PianoKeyboard {...lab} marks={marks} sounding={[60]} />);
    expect(key(60)).toHaveClass('bg-destaque');
    expect(key(60)).toHaveAttribute('aria-pressed', 'true');
    expect(key(62)).not.toHaveClass('bg-destaque');
    rerender(<PianoKeyboard {...lab} marks={marks} sounding={[]} />);
    expect(key(60)).not.toHaveClass('bg-destaque');
  });

  it('names every key for screen readers, black ones too', () => {
    render(<PianoKeyboard {...lab} keyName={(midi) => `tecla ${midi}`} />);
    expect(screen.getByRole('button', { name: 'tecla 60' })).toBe(key(60));
    expect(screen.getByRole('button', { name: 'tecla 61' })).toBe(key(61));
  });
});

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

  it('a key of a scale: its degree, the name it has there, and no state of a button chosen', () => {
    render(
      <PianoKeyboard
        view={{ first: parsePitchedNote('C4'), whiteKeys: 8, labels: true, lit: [] }}
        marks={{ 65: 'inside' }}
        keyInfo={{ 65: { kind: 'degrees', degrees: ['7'], name: 'Mi♯' } }}
        onTap={() => {}}
        noteName={(p) => p.note.letter}
        keyName={(midi) => `key ${midi}`}
      />,
    );
    const inside = screen.getByRole('button', { name: 'key 65' });
    expect(inside).toHaveTextContent('7Mi♯');
    expect(inside).not.toHaveAttribute('aria-pressed');
    expect(screen.getByRole('button', { name: 'key 67' })).toHaveTextContent('G');
  });

  it('goes to the one key sounding when it is out of view, and only when asked', () => {
    const shown = (follow: boolean, sounding: number[]) => (
      <PianoKeyboard
        view={{ first: FOLLOWED, whiteKeys: 15, labels: false, lit: [] }}
        follow={follow}
        sounding={sounding}
        noteName={(p) => p.note.letter}
      />
    );
    for (const follow of [true, false]) {
      const { container, rerender, unmount } = render(shown(follow, []));
      const box = container.querySelector<HTMLElement>('.overflow-x-auto')!;
      // jsdom has no layout: a screen of 320px, and the last key at 616px
      Object.defineProperty(box, 'clientWidth', { value: 320 });
      const last = container.querySelector<HTMLElement>('[data-midi="84"]')!;
      Object.defineProperty(last, 'offsetLeft', { value: 616 });
      Object.defineProperty(last, 'offsetWidth', { value: 44 });
      rerender(shown(follow, [60, 84]));
      expect(box.scrollLeft).toBe(0);
      rerender(shown(follow, [84]));
      expect(box.scrollLeft).toBe(follow ? 478 : 0);
      unmount();
    }
  });

  it('is lower on a computer only when asked', () => {
    for (const lowOnWide of [false, true]) {
      const { container, unmount } = render(
        <PianoKeyboard
          view={{ first: FOLLOWED, whiteKeys: 8, labels: false, lit: [] }}
          short
          lowOnWide={lowOnWide}
          noteName={(p) => p.note.letter}
        />,
      );
      expect(container.querySelector('.lg\\:h-\\[160px\\]') !== null).toBe(lowOnWide);
      unmount();
    }
  });
});
