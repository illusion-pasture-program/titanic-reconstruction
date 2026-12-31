// The bridge has its made instruments (trades/bridge-gear.mjs), and the old symbols of front.mjs,
// topside.mjs and masts.mjs are left out. FRESH_BRIDGE=old brings those back, for comparison.
export const NEW = globalThis.process?.env?.FRESH_BRIDGE !== 'old';
