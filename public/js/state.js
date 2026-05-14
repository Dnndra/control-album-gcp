/**
 * state.js — Central state store for the FIFA WC 2026 Sticker Tracker.
 *
 * To avoid a circular dependency with app.js (which imports state.js and also
 * defines render()), app.js registers its render function via setRenderFn()
 * during initialisation. All mutation helpers call _render() after updating
 * state so the UI stays in sync.
 */

// ---------------------------------------------------------------------------
// Render function registration (lazy / deferred to break circular dep)
// ---------------------------------------------------------------------------

/** @type {(() => void) | null} */
let _renderFn = null;

/**
 * Called once by app.js on startup to register the render function.
 * @param {() => void} fn
 */
export function setRenderFn(fn) {
  _renderFn = fn;
}

/** Calls the registered render function if one has been set. */
function _render() {
  if (_renderFn) _renderFn();
}

// ---------------------------------------------------------------------------
// State shape
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} FilterState
 * @property {string}  search
 * @property {string}  section
 * @property {boolean} showMissing
 * @property {boolean} showRepeated
 */

/**
 * @typedef {Object} AppState
 * @property {import('firebase/auth').User | null} user
 * @property {Array<Object>} stickers
 * @property {boolean} loading
 * @property {string | null} error
 * @property {FilterState} filter
 */

/** @type {AppState} */
export const state = {
  user: null,
  stickers: [],
  loading: false,
  error: null,
  filter: {
    search: '',
    section: 'all',
    showMissing: false,
    showRepeated: false,
  },
};

// ---------------------------------------------------------------------------
// Mutation helpers
// ---------------------------------------------------------------------------

/**
 * Shallow-merges `patch` into `state` and triggers a re-render.
 *
 * Only top-level keys are merged. To update nested objects (e.g. `filter`),
 * pass the full replacement value for that key.
 *
 * @param {Partial<AppState>} patch
 */
export function setState(patch) {
  Object.assign(state, patch);
  _render();
}

/**
 * Optimistically applies `delta` to the quantity of the sticker identified by
 * `stickerId`. The resulting quantity is clamped to a minimum of 0.
 * Triggers a re-render after the mutation.
 *
 * @param {string} stickerId
 * @param {number} delta  — typically +1 or -1
 */
export function setQuantityOptimistic(stickerId, delta) {
  const sticker = state.stickers.find((s) => s.stickerId === stickerId);
  if (sticker) {
    sticker.quantity = Math.max(0, sticker.quantity + delta);
  }
  _render();
}

/**
 * Reverts the quantity of a sticker to `previousQty` after a failed API call.
 * Triggers a re-render after the mutation.
 *
 * @param {string} stickerId
 * @param {number} previousQty
 */
export function revertQuantity(stickerId, previousQty) {
  const sticker = state.stickers.find((s) => s.stickerId === stickerId);
  if (sticker) {
    sticker.quantity = previousQty;
  }
  _render();
}
