import type { ptBR } from '@clube/i18n';
import { ApiError } from './http';

/** Translation key of an error message: "errors.<name>". */
export type ErrorKey = `errors.${keyof typeof ptBR.errors}`;

/** Translation key for an error, given what each HTTP status means in that form. */
export function errorMessageKey(error: unknown, byStatus: Partial<Record<number, ErrorKey>> = {}): ErrorKey {
  if (error instanceof ApiError) {
    const specific = byStatus[error.status];
    if (specific) return specific;
    if (error.status === 400) return 'errors.invalidData';
    if (error.status === 429) return 'errors.locked';
    return 'errors.generic';
  }
  if (error instanceof TypeError) return 'errors.network';
  return 'errors.generic';
}
