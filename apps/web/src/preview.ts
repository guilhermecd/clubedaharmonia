/**
 * Stages still being built (`STAGES_IN_PROGRESS`) can be tried by a teacher where the build says
 * so: always in development, and in the homologação build (`VITE_PREVIEW_PARTS=true`, set in
 * `.do/app.yaml`). Never in production. The API decides too (`PREVIEW_PARTS`): without it, a
 * part not ready is refused whatever the screen shows. No student ever sees them.
 */
export const PREVIEW_PARTS = import.meta.env.DEV || import.meta.env.VITE_PREVIEW_PARTS === 'true';
