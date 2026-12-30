/**
 * Game rules of Clube da Harmonia, separate from the screens.
 *
 * The API uses them to draw and grade rounds; the app uses the same rules to
 * show feedback at once. Each game lives in its own folder.
 *
 * @packageDocumentation
 */
export * from './random';
export * from './lightning/treble-reading';
export * from './trail';
export * from './keyboard';
export * from './staff';
export * from './listen';
export * from './rhythm';
export * from './pitch';
export * from './scale';
export * from './keysig';
export * from './interval';
export * from './chord';
export * from './modes';
export * from './recipe';
export * from './v2';
export * from './contracts/public-question';
