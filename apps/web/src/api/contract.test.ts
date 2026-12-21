/**
 * The generated client (orval, from the API's Swagger) and the contract of `@clube/games` are
 * the same: a question the API documents is a `PublicQuestion` the screens take as it is, with
 * no conversion, and every kind of `PublicQuestion` is documented. The API checks the other half
 * (its Swagger classes against the same types: apps/api/src/games/dto/questions/contract.check.ts).
 */
import type { PublicQuestion, TrailAnswer } from '@clube/games';
import { describe, expectTypeOf, it } from 'vitest';
import type { MixedQuestionDto, ReviewItemDto, StoredAnswerDto, TrailRoundDto } from './generated';

type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;
type Generated = TrailRoundDto['questions'][number];

describe('the generated client is the contract of the questions', () => {
  it('a question of any round is a PublicQuestion, and every PublicQuestion is documented', () => {
    expectTypeOf<Generated>().toExtend<PublicQuestion>();
    expectTypeOf<DeepMutable<PublicQuestion>>().toExtend<Generated>();
    expectTypeOf<MixedQuestionDto['question']>().toEqualTypeOf<Generated>();
    expectTypeOf<ReviewItemDto['question']>().toEqualTypeOf<Generated>();
  });

  it('every stored answer is documented', () => {
    expectTypeOf<DeepMutable<TrailAnswer>>().toExtend<StoredAnswerDto>();
  });
});
