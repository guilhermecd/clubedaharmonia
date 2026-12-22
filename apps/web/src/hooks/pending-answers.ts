import { API_URL } from '../api/http';
import { session } from '../auth/session';

/**
 * The answer sent to the API and not confirmed yet (no connection, the page closed while it was
 * on its way), kept on the device so it can go again: never the progress, never a grade, never a
 * right answer. One per round, by API and by user (a shared device keeps nothing of the others),
 * for as long as a round can be taken up again. The API stays the only source: an answer it
 * already has is never sent over it (`useRound`).
 */
export interface PendingAnswer {
  position: number;
  answer: unknown;
  timeMs: number;
}

const PREFIX = 'clube.pending-answer';
/** As long as the API takes a round up again (24 hours). */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const keyOf = (sessionId: string): string | undefined => {
  const user = session.get()?.user.id;
  return user ? `${PREFIX}:${API_URL}:${user}:${sessionId}` : undefined;
};

const isPending = (value: unknown): value is PendingAnswer & { savedAt: number } => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Number.isInteger(v.position) &&
    typeof v.timeMs === 'number' &&
    typeof v.savedAt === 'number' &&
    typeof v.answer === 'object' &&
    v.answer !== null
  );
};

/** Keys of this app's pending answers in the storage. */
const storedKeys = (): string[] =>
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(
    (key): key is string => key?.startsWith(`${PREFIX}:`) ?? false,
  );

export const pendingAnswers = {
  save(sessionId: string, entry: PendingAnswer): void {
    const key = keyOf(sessionId);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify({ ...entry, savedAt: Date.now() }));
    } catch {
      // a full or blocked storage only loses the copy: the answer still waits on the screen
    }
  },

  /** The answer kept for a round of the user logged in, if any and not too old. */
  load(sessionId: string): PendingAnswer | undefined {
    const key = keyOf(sessionId);
    if (!key) return undefined;
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (!isPending(value) || Date.now() - value.savedAt > MAX_AGE_MS) {
        localStorage.removeItem(key);
        return undefined;
      }
      return { position: value.position, answer: value.answer, timeMs: value.timeMs };
    } catch {
      return undefined;
    }
  },

  clear(sessionId: string): void {
    const key = keyOf(sessionId);
    if (key) localStorage.removeItem(key);
  },

  /** Forgets every pending answer, or every one but those of a user (another one logged in). */
  clearAll(keepUser?: string): void {
    for (const key of storedKeys()) {
      if (!keepUser || !key.endsWith(`:${keepUser}:${key.split(':').pop()}`)) localStorage.removeItem(key);
    }
  },
};
