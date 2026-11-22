/**
 * Shared Browser API abstraction.
 * Resolves browser namespace across Chromium (chrome) and Firefox (browser).
 */
export const extApi = (globalThis.browser ?? globalThis.chrome) as typeof chrome;
