import { type Theme, type UserDto, getMe, updateSettings } from '../api/generated';
import { ApiError } from '../api/http';
import { session } from '../auth/session';

/** The Configurações of whoever is using the app. */
export interface Settings {
  theme: Theme;
  soundOn: boolean;
}

export interface SettingsState extends Settings {
  /** The last change did not reach the account: it is only on this device for now. */
  unsaved: boolean;
}

/** Read by the script in index.html too, which sets the theme before the first paint. */
const STORAGE_KEY = 'clube.settings';
/** Changes still to send, by user: on a shared device, each one goes only to its own account. */
const PENDING_KEY = 'clube.settingsPending';
const DEFAULTS: Settings = { theme: 'auto', soundOn: true };
const THEMES: readonly unknown[] = ['auto', 'light', 'dark'];
/** Tries again by itself this often while a change waits (the server may be down, not the internet). */
const RETRY_MS = 30_000;
const TIMEOUT_MS = 10_000;

type Pending = Record<string, Partial<Settings>>;

/** The valid settings in a stored or received object; anything else is left out. */
function pick(value: unknown): Partial<Settings> {
  const { theme, soundOn } = (value ?? {}) as Partial<Settings>;
  return {
    ...(THEMES.includes(theme) && { theme: theme! }),
    ...(typeof soundOn === 'boolean' && { soundOn }),
  };
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

const readPending = () => (readJson(PENDING_KEY) ?? {}) as Pending;
const pendingOf = (userId: string) => pick(readPending()[userId]);

function writePending(userId: string, change: Partial<Settings>): void {
  const { [userId]: _old, ...others } = readPending();
  const all = Object.keys(change).length > 0 ? { ...others, [userId]: change } : others;
  localStorage.setItem(PENDING_KEY, JSON.stringify(all));
}

/** `data-tema` on <html> picks the theme; without it, the device decides. */
function applyTheme(theme: Theme): void {
  if (theme === 'auto') delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = theme === 'dark' ? 'escuro' : 'claro';
}

let state: SettingsState = { ...DEFAULTS, ...pick(readJson(STORAGE_KEY)), unsaved: false };
const listeners = new Set<() => void>();

function set(change: Partial<SettingsState>): void {
  const next = { ...state, ...change };
  if (next.theme === state.theme && next.soundOn === state.soundOn && next.unsaved === state.unsaved) return;
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: state.theme, soundOn: state.soundOn }));
  applyTheme(state.theme);
  listeners.forEach((listener) => listener());
}

/** What the account says, except for the changes it did not get yet. */
function applyAccount(user: UserDto): void {
  set({ ...pick(user), ...pendingOf(user.id) });
}

let syncing: Promise<void> | undefined;
let retry: number | undefined;

/** Sends what is waiting; with nothing waiting, reads the account (changed on another device?). */
async function syncOnce(): Promise<void> {
  for (;;) {
    const userId = session.get()?.user.id;
    if (!userId) return set({ unsaved: false });
    const sent = pendingOf(userId);
    const waiting = Object.keys(sent).length > 0;
    const options = { signal: AbortSignal.timeout(TIMEOUT_MS) };
    try {
      const account = waiting ? await updateSettings(sent, options) : await getMe(options);
      if (waiting) {
        // a newer choice, made while this one was on its way, still has to go
        const left = Object.entries(pendingOf(userId)).filter(([k, v]) => sent[k as keyof Settings] !== v);
        writePending(userId, Object.fromEntries(left));
      }
      if (session.get()?.user.id !== userId) continue;
      applyAccount(account);
      if (Object.keys(pendingOf(userId)).length > 0) continue;
      return set({ unsaved: false });
    } catch (error) {
      // logged out, or another user came in: their own sync decides
      if (session.get()?.user.id !== userId) continue;
      // the API refused the change: sending it again would not help
      if (waiting && error instanceof ApiError && error.status < 500) {
        writePending(userId, {});
        continue;
      }
      const stillWaiting = Object.keys(pendingOf(userId)).length > 0;
      set({ unsaved: stillWaiting });
      if (stillWaiting) retry = window.setTimeout(() => void settings.sync(), RETRY_MS);
      return;
    }
  }
}

/**
 * Theme and sound of the app, outside React because the audio code reads them too. Kept on the
 * device (valid before the login and without internet) and in the account (valid on any device).
 * The account wins, unless a change made here is still waiting to be sent.
 */
export const settings = {
  get(): SettingsState {
    return state;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Changes a setting at once on this device, then sends it to the account. */
  change(change: Partial<Settings>): void {
    set(change);
    const userId = session.get()?.user.id;
    if (!userId) return;
    writePending(userId, { ...pendingOf(userId), ...change });
    void settings.sync();
  },
  /** Brings device and account together. One at a time; a change made meanwhile goes next. */
  sync(): Promise<void> {
    window.clearTimeout(retry);
    syncing ??= syncOnce().finally(() => {
      syncing = undefined;
      const userId = session.get()?.user.id;
      if (userId && !state.unsaved && Object.keys(pendingOf(userId)).length > 0) void settings.sync();
    });
    return syncing;
  },
  /**
   * Follows the login and the internet while the app is open. Returns how to stop.
   */
  connect(): () => void {
    const sync = () => void settings.sync();
    const onVisible = () => document.visibilityState === 'visible' && sync();
    const unsubscribe = session.subscribe((current) => {
      if (current) applyAccount(current.user);
      sync();
    });
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', onVisible);
    sync();
    return () => {
      unsubscribe();
      window.clearTimeout(retry);
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },
};

applyTheme(state.theme);
