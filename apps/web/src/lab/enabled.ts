/**
 * The Laboratório only exists in a build made with `VITE_LAB_ENABLED=true` (development, homologação
 * and the browser tests). Without it the site has no card, no menu item and no route, and the screen is
 * left out of the files; the CI checks that.
 */
export const LAB_ENABLED = import.meta.env.VITE_LAB_ENABLED === 'true';

/** Where the card and the menu lead: the first tab. */
export const LAB_PATH = '/lab/keyboard';
