/**
 * The questions in Swagger: `oneOf` by `kind`, with `discriminator`, so the generated client
 * (orval) gets a union the app tells apart by `kind`. Two shapes that share a value of the
 * discriminator (the three Monte a sequência, the two `inside` of Ache no instrumento) are a
 * union of their own, which Nest cannot declare from a class: `addQuestionUnions` writes them
 * into the document.
 */
import type { OpenAPIObject } from '@nestjs/swagger';
import { LISTEN_OPTIONS, oneOfBy, ref } from './parts.dto.js';
import { FIND_PROMPTS, INSIDE_PROMPT, NAME_STIMULI, PLACE_PROMPTS } from './prompts.dto.js';
import { QUESTION_DTOS, SEQUENCE_QUESTION } from './questions.dto.js';
import { PITCH_MODELS } from './pitch.dto.js';
import { RHYTHM_MODELS } from './rhythm.dto.js';
import { SCALE_MODELS } from './scale.dto.js';
import { KEYSIG_MODELS } from './keysig.dto.js';
import { INTERVAL_MODELS } from './interval.dto.js';
import { CHORD_MODELS } from './chord.dto.js';

const UNIONS = [SEQUENCE_QUESTION, INSIDE_PROMPT] as const;

/** The schema of one question: any kind, told apart by `kind`. */
export function questionSchema() {
  const { oneOf, discriminator } = oneOfBy('kind', QUESTION_DTOS);
  return {
    oneOf: [...oneOf, ref(SEQUENCE_QUESTION.name)],
    discriminator: {
      ...discriminator,
      mapping: { ...discriminator.mapping, sequence: ref(SEQUENCE_QUESTION.name).$ref },
    },
  };
}

/** Every class of the questions, for Swagger to document (`extraModels`). */
export const QUESTION_MODELS = [
  ...Object.values(QUESTION_DTOS),
  ...SEQUENCE_QUESTION.models,
  ...new Set([
    ...Object.values(FIND_PROMPTS),
    ...INSIDE_PROMPT.models,
    ...Object.values(NAME_STIMULI),
    ...Object.values(PLACE_PROMPTS),
    ...Object.values(LISTEN_OPTIONS),
    ...RHYTHM_MODELS,
    ...PITCH_MODELS,
    ...SCALE_MODELS,
    ...KEYSIG_MODELS,
    ...INTERVAL_MODELS,
    ...CHORD_MODELS,
  ]),
];

/** Writes the unions that share a value of their discriminator into the document. */
export function addQuestionUnions(document: OpenAPIObject): OpenAPIObject {
  const schemas = (document.components ??= {}).schemas ?? {};
  for (const union of UNIONS) schemas[union.name] = { oneOf: union.models.map(ref) };
  document.components.schemas = schemas;
  return document;
}
