/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API, e.g. http://localhost:3000 */
  readonly VITE_API_URL?: string;
  /** 'true' only in the build of the browser tests: the sounds may wait less (`audio/sound-clock.ts`). */
  readonly VITE_TEST_SOUND_CLOCK?: string;
  /** 'true' puts the Laboratório in the build (`lab/enabled.ts`). */
  readonly VITE_LAB_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
