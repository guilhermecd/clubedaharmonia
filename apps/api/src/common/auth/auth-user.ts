import type { UserKind } from '../../generated/prisma/enums.js';

/** The logged-in user, taken from the access token. */
export interface AuthUser {
  id: string;
  kind: UserKind;
  /** For a student: the class they logged in with (their rounds are recorded for it). */
  classroomId?: string | undefined;
}

/** Claims stored in the access token. */
export interface TokenPayload {
  sub: string;
  kind: UserKind;
  /** Student's class, from the invite code used to log in. */
  cid?: string;
}
