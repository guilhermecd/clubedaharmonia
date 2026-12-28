import { hash } from './signatures';

/** Semente reproduzível (32 bits positivos), no lugar do `newSeed()` da API. */
export function seedFor(...parts: (string | number)[]): number {
  const h = hash(parts.join('|'));
  let n = 0;
  for (const c of h) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return (n % 0x7ffffffe) + 1;
}

/** Gerador pseudoaleatório reproduzível em [0, 1) (LCG), só para decisões da simulação. */
export function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
}
