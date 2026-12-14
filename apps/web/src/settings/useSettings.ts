import { useSyncExternalStore } from 'react';
import { type SettingsState, settings } from './settings';

/** The Configurações, followed by the component. */
export function useSettings(): SettingsState {
  return useSyncExternalStore(settings.subscribe, settings.get);
}

const darkDevice = () => window.matchMedia?.('(prefers-color-scheme: dark)');

/**
 * Whether the dark theme is on screen now: chosen, or followed from the device. For drawings
 * that read colors once (the staff) and must be drawn again when it changes.
 */
export function useIsDark(): boolean {
  const { theme } = useSettings();
  const device = useSyncExternalStore(
    (listener) => {
      const query = darkDevice();
      query?.addEventListener('change', listener);
      return () => query?.removeEventListener('change', listener);
    },
    () => darkDevice()?.matches ?? false,
  );
  return theme === 'auto' ? device : theme === 'dark';
}
