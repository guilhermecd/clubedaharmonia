import { describe, expect, it } from 'vitest';
import { ptBR, recursos } from './index';

function folhas(obj: object, prefixo = ''): [string, unknown][] {
  return Object.entries(obj).flatMap(([chave, valor]) =>
    typeof valor === 'object' && valor !== null
      ? folhas(valor, `${prefixo}${chave}.`)
      : [[`${prefixo}${chave}`, valor] as [string, unknown]],
  );
}

describe('traduções', () => {
  it('pt-BR é o idioma registrado', () => {
    expect(recursos['pt-BR'].translation).toBe(ptBR);
  });

  it('nenhum texto vazio', () => {
    for (const [chave, texto] of folhas(ptBR)) {
      expect(typeof texto, chave).toBe('string');
      expect((texto as string).trim(), chave).not.toBe('');
    }
  });
});
