import type { UserKind } from '../../generated/prisma/enums.js';

/** The logged-in user, taken from the access token. */
export interface AuthUser {
  id: string;
  kind: UserKind;
}

/** Claims stored in the access token. */
export interface TokenPayload {
  sub: string;
  kind: UserKind;
}
