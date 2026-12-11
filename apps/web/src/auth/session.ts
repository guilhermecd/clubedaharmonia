import type { UserDto } from '../api/generated';

const STORAGE_KEY = 'clube.session';

export interface Session {
  accessToken: string;
  user: UserDto;
}

type Listener = (session: Session | null) => void;
const listeners = new Set<Listener>();

function read(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

/**
 * The logged-in session, kept in localStorage so the student stays logged in on their device.
 * Components follow it through useAuth(); the API client reads the token from here.
 */
export const session = {
  get(): Session | null {
    return read();
  },
  getToken(): string | null {
    return read()?.accessToken ?? null;
  },
  set(value: Session): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    listeners.forEach((listener) => listener(value));
  },
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
    listeners.forEach((listener) => listener(null));
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
