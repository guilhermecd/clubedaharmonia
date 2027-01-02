import { parsePitchedNote } from '@clube/theory';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../../i18n';
import { PianoKeyboard } from './PianoKeyboard';

type Props = Parameters<typeof PianoKeyboard>[0];
const view = { first: parsePitchedNote('C4'), whiteKeys: 8, labels: true, lit: [] };
const noteName: Props['noteName'] = (p) => p.note.letter;
const onTap = () => undefined;

/** One of each way the trail shows the keyboard. */
const CASES: Record<string, Partial<Props>> = {
  'buttons with names': { onTap },
  'answered, every mark': {
    onTap,
    disabled: true,
    marks: { 60: 'chosen', 61: 'chosen', 62: 'correct', 63: 'wrong', 64: 'missed', 66: 'missed' },
  },
  'a picture with lit keys and numbers': {
    view: { ...view, labels: false, lit: [61, 64] },
    numbers: [60, 64],
    label: 'duas teclas',
  },
  'the Dó central, the areas of the groups and a way': {
    onTap,
    middleC: true,
    groupAreas: true,
    way: { from: 60, to: 62 },
  },
  'small, in an answer': { mini: true, fit: true, dot: 67 },
  'lower, after the answer': { onTap, short: true, fit: true },
};

/**
 * The keyboard of T1 to T12, as it was before the Laboratório: the file was recorded without the
 * options that came with it (`keyInfo`, `sounding`, `keyName`), which only add to it when given.
 */
describe('PianoKeyboard without the options of the Laboratório', () => {
  it.each(Object.entries(CASES))('%s: the same HTML as before', async (name, props) => {
    const { container } = render(<PianoKeyboard view={view} noteName={noteName} {...props} />);
    const html = container.innerHTML.replaceAll('><', '>\n<') + '\n';
    await expect(html).toMatchFileSnapshot(`./reference/keyboard-${name.replace(/[^a-z]+/gi, '-')}.html`);
  });
});
