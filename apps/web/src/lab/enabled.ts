/**
 * The Laboratório only exists in a build made with `VITE_LAB_ENABLED=true` (development, homologação
 * and the browser tests). Without it the site has no card, no menu item and no route, and the screen is
 * left out of the files; the CI checks that.
 */
export const LAB_ENABLED = import.meta.env.VITE_LAB_ENABLED === 'true';

/** The tabs, in the order they are shown. */
export const LAB_TABS = ['keyboard', 'scales', 'intervals'] as const;
export type LabTab = (typeof LAB_TABS)[number];
export const labTabPath = (tab: LabTab) => `/lab/${tab}`;

/** Where the card and the menu lead: the first tab. */
export const LAB_PATH = labTabPath('keyboard');
