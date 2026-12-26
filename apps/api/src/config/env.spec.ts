import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { isHomologationOrigin, mayOpenEveryBuiltStage, validateEnv } from './env.js';

const base = { DATABASE_URL: 'postgres://x', JWT_SECRET: 'a secret long enough for the tests' };

describe('STAGE_AVAILABILITY', () => {
  it("is 'authorized' (production) when missing", () => {
    expect(validateEnv(base).STAGE_AVAILABILITY).toBe('authorized');
  });

  it("'implemented' only for a computer of development or the site of homologação", () => {
    expect(mayOpenEveryBuiltStage('http://localhost:5173')).toBe(true);
    expect(mayOpenEveryBuiltStage('http://127.0.0.1:4173')).toBe(true);
    expect(mayOpenEveryBuiltStage('https://teste.clubedaharmonia.com.br')).toBe(true);
    expect(mayOpenEveryBuiltStage('https://clubedaharmonia.com.br')).toBe(false);
    expect(mayOpenEveryBuiltStage('https://app.clubedaharmonia.com.br')).toBe(false);
    // every origin counts: homologação together with another site is not homologação
    expect(mayOpenEveryBuiltStage('https://teste.clubedaharmonia.com.br,https://clubedaharmonia.com.br')).toBe(false);
  });

  it("the API does not start with 'implemented' on a site that is not homologação", () => {
    const homologation = {
      ...base,
      STAGE_AVAILABILITY: 'implemented',
      WEB_ORIGIN: 'https://teste.clubedaharmonia.com.br',
    };
    expect(validateEnv(homologation).STAGE_AVAILABILITY).toBe('implemented');
    expect(() =>
      validateEnv({ ...base, STAGE_AVAILABILITY: 'implemented', WEB_ORIGIN: 'https://clubedaharmonia.com.br' }),
    ).toThrow(/STAGE_AVAILABILITY/);
    expect(() =>
      validateEnv({ ...base, STAGE_AVAILABILITY: 'authorized', WEB_ORIGIN: 'https://clubedaharmonia.com.br' }),
    ).not.toThrow();
    expect(() => validateEnv({ ...base, STAGE_AVAILABILITY: 'everything' })).toThrow(/STAGE_AVAILABILITY/);
  });
});

describe('isHomologationOrigin', () => {
  it('only the site of homologação, alone', () => {
    expect(isHomologationOrigin('https://teste.clubedaharmonia.com.br')).toBe(true);
    expect(isHomologationOrigin(' https://teste.clubedaharmonia.com.br ')).toBe(true);
    expect(isHomologationOrigin('https://clubedaharmonia.com.br')).toBe(false);
    expect(isHomologationOrigin('http://localhost:5173')).toBe(false);
    expect(isHomologationOrigin('https://teste.clubedaharmonia.com.br,https://clubedaharmonia.com.br')).toBe(false);
  });
});
