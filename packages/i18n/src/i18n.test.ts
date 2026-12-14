import { describe, expect, it } from 'vitest';
import { ptBR, resources } from './index';

function leaves(obj: object, prefix = ''): [string, unknown][] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? leaves(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value] as [string, unknown]],
  );
}

describe('translations', () => {
  it('pt-BR is registered', () => {
    expect(resources['pt-BR'].translation).toBe(ptBR);
  });

  it('no text is empty', () => {
    for (const [key, text] of leaves(ptBR)) {
      expect(typeof text, key).toBe('string');
      expect((text as string).trim(), key).not.toBe('');
    }
  });

  it('low always comes before high, as on the keyboard and on the buttons', () => {
    for (const [key, text] of leaves(ptBR)) {
      const low = (text as string).search(/grave/i);
      const high = (text as string).search(/agud[oa]/i);
      if (low >= 0 && high >= 0) expect(low, key).toBeLessThan(high);
    }
  });
});
