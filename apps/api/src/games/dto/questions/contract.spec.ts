import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  type PlannedQuestion,
  STAGES,
  drawEvidencedRound,
  evidenceOf,
  findSubstage,
  publicQuestion,
} from '@clube/games';
import { describe, expect, it } from 'vitest';
import { mixedRoundDto, trailRoundDto } from '../../question-dto.mapper.js';

/**
 * Every question the API sends fits the Swagger it publishes (apps/api/openapi.json, the file the
 * front's client is generated from; the CI checks that the file is the one the code makes): no
 * field left out of the documentation, none missing, no value outside its list, and each one
 * matches exactly one shape of its union. The classes themselves are checked against the domain
 * at compile time (contract.check.ts); this checks what really goes out, draw by draw.
 */

type Schema = {
  readonly $ref?: string;
  readonly type?: string;
  readonly enum?: readonly unknown[];
  readonly nullable?: boolean;
  readonly properties?: Record<string, Schema>;
  readonly required?: readonly string[];
  readonly items?: Schema;
  readonly oneOf?: readonly Schema[];
  readonly allOf?: readonly Schema[];
  readonly discriminator?: { readonly propertyName: string; readonly mapping?: Record<string, string> };
};

const document = JSON.parse(readFileSync(join(import.meta.dirname, '../../../../openapi.json'), 'utf8')) as {
  components: { schemas: Record<string, Schema> };
};
const schemas = document.components.schemas;
const resolve = (ref: string): Schema => {
  const schema = schemas[ref.replace('#/components/schemas/', '')];
  if (!schema) throw new Error(`${ref} is not in openapi.json`);
  return schema;
};

/** The problems of a value against a schema of the document (empty: it fits). */
function problems(value: unknown, schema: Schema, path: string): string[] {
  if (schema.$ref) return problems(value, resolve(schema.$ref), path);
  if (value === null && schema.nullable) return [];
  if (schema.allOf) return schema.allOf.flatMap((part) => problems(value, part, path));
  if (value === null) return [`${path}: null`];
  if (schema.oneOf) {
    if (schema.discriminator) {
      const key = (value as Record<string, unknown>)[schema.discriminator.propertyName];
      const ref = schema.discriminator.mapping?.[String(key)];
      return ref ? problems(value, { $ref: ref }, path) : [`${path}: ${String(key)} is not in the union`];
    }
    const each = schema.oneOf.map((option) => problems(value, option, path));
    const fits = each.filter((found) => found.length === 0).length;
    if (fits === 1) return [];
    return [`${path}: fits ${fits} shapes of the union${fits ? '' : ` (${each.map((found) => found[0]).join('; ')})`}`];
  }
  if (schema.enum && !schema.enum.includes(value)) return [`${path}: ${JSON.stringify(value)} is not in its list`];
  switch (schema.type) {
    case 'array':
      if (!Array.isArray(value)) return [`${path}: not a list`];
      return value.flatMap((item, i) => (schema.items ? problems(item, schema.items, `${path}.${i}`) : []));
    case 'string':
    case 'boolean':
      return typeof value === schema.type ? [] : [`${path}: not a ${schema.type}`];
    case 'number':
      return typeof value === 'number' ? [] : [`${path}: not a number`];
    case 'integer':
      return Number.isInteger(value) ? [] : [`${path}: not an integer`];
    default: {
      if (typeof value !== 'object' || Array.isArray(value)) return [`${path}: not an object`];
      const fields = value as Record<string, unknown>;
      const properties = schema.properties ?? {};
      return [
        ...(schema.required ?? []).filter((name) => !(name in fields)).map((name) => `${path}.${name}: missing`),
        ...Object.entries(fields).flatMap(([name, field]) =>
          properties[name] ? problems(field, properties[name], `${path}.${name}`) : [`${path}.${name}: not documented`],
        ),
      ];
    }
  }
}

/** 20 rounds of every level of the trail, as the API keeps them. */
const LEVELS = STAGES.flatMap((stage) => stage.substages).flatMap((s) =>
  Array.from({ length: s.levels }, (_, i) => [s.id, i + 1] as const),
);
const planned = (substage: string, level: number): PlannedQuestion[] =>
  Array.from({ length: 20 }, (_, i) => drawEvidencedRound(substage, level, i * 7919 + 1, i % 4))
    .flat()
    .map((q) => ({ substage, level, question: q.question, evidence: evidenceOf(q) }));

describe('what the API sends is what its Swagger says', () => {
  it.each(LEVELS)('%s level %i: a round of the trail', (substage, level) => {
    const questions = planned(substage, level);
    const part = findSubstage(substage)!.substage;
    const round = trailRoundDto('00000000-0000-4000-8000-000000000000', part, level, questions);
    const found = problems(round, { $ref: 'TrailRoundDto' }, 'round');
    expect(found.slice(0, 5)).toEqual([]);
  });

  it.each(LEVELS)('%s level %i: a round of several parts and the Revisão', (substage, level) => {
    const questions = planned(substage, level);
    const round = mixedRoundDto('00000000-0000-4000-8000-000000000000', questions);
    expect(problems(round, { $ref: 'MixedRoundDto' }, 'mixed').slice(0, 5)).toEqual([]);
    for (const { question } of questions.slice(0, 10)) {
      const item = resolve('ReviewItemDto').properties!.question!;
      expect(problems(publicQuestion(question), item, 'review.question')).toEqual([]);
    }
  });

  it('a field left out of the Swagger, a value outside its list or a missing field is caught', () => {
    const question = planned('T3.2', 1)[0]!.question;
    const sent = { ...publicQuestion(question) } as Record<string, unknown>;
    const union = resolve('MixedQuestionDto').properties!.question!;
    expect(problems({ ...sent, secret: 1 }, union, 'q')).toEqual(['q.secret: not documented']);
    expect(problems({ ...sent, kind: 'interval' }, union, 'q')).toEqual(['q: interval is not in the union']);
    const { index: _, ...missing } = sent;
    expect(problems(missing, union, 'q')).toEqual(['q.index: missing']);
  });
});
