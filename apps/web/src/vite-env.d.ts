/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API, e.g. http://localhost:3000 */
  readonly VITE_API_URL?: string;
  /** 'true' only in the build of the browser tests: the sounds may wait less (`audio/sound-clock.ts`). */
  readonly VITE_TEST_SOUND_CLOCK?: string;
  /** 'true' in the homologação build: a teacher may try stages still being built (`preview.ts`). */
  readonly VITE_PREVIEW_PARTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
