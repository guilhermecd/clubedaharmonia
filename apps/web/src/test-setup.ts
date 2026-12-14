import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import './i18n';

// no test reaches a real server: a development API running on this computer would answer it.
// Tests that need answers install their own (fakeApi, fakeApiRoutes).
globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'));

// jsdom has no layout: scrolling does nothing
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

// jsdom has no screen either: tests run as on a wide one, unless they say otherwise
window.matchMedia = (query: string) =>
  ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as never;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
