/**
 * app.js — Application entry point and render loop.
 *
 * Responsibilities:
 *  - Initialise Firebase with the project config
 *  - Register the render function with state.js (breaks circular dependency)
 *  - Subscribe to auth state changes and load the user's collection on sign-in
 *  - Render the correct view (landingView or collectionView) on every state change
 *
 * Uses the Firebase compat SDK (v10) loaded via CDN in index.html.
 *
 * Validates: Requirements 1.3, 1.5, 3.1, 3.3, 3.4
 */

import { state, setState, setRenderFn, setQuantityOptimistic, revertQuantity } from './state.js';
import { onAuthChange, signOut } from './auth.js';
import { getUserCollection, updateStickerQuantity } from './api.js';
import { landingView, attachLandingHandlers } from './components/landingView.js';
import { collectionView, attachCollectionHandlers } from './components/collectionView.js';

// ---------------------------------------------------------------------------
// Firebase initialisation
// ---------------------------------------------------------------------------

/**
 * Replace these placeholder values with your actual Firebase project config.
 * You can find them in the Firebase console under Project Settings → General.
 */
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

firebase.initializeApp(firebaseConfig);

// ---------------------------------------------------------------------------
// Render loop
// ---------------------------------------------------------------------------

/**
 * Reads the current state and renders the appropriate view into #app.
 *
 * - No user  → landingView
 * - User set → collectionView
 *
 * After injecting HTML, the corresponding handler-attachment function is
 * called to wire up event listeners.
 *
 * Requirement 3.3, 3.4 — collection view is shown when authenticated;
 * landing view is shown when signed out.
 */
export function render() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  if (state.user === null) {
    // Requirement 1.3 — unauthenticated users see the sign-in screen.
    appEl.innerHTML = landingView();
    attachLandingHandlers();
  } else {
    // Requirement 3.3, 3.4 — authenticated users see the collection view.
    appEl.innerHTML = collectionView(state);
    attachCollectionHandlers(
      /* onSignOut      */ () => signOut(),
      /* onRetry        */ () => loadCollection(),
      /* onFilterChange */ (patch) => setState({ filter: { ...state.filter, ...patch } }),
      /* onQuantityChange */ (stickerId, delta) => handleQuantityChange(stickerId, delta)
    );
  }
}

// Register render with state.js so state mutations can trigger re-renders
// without creating a circular import dependency.
setRenderFn(render);

// ---------------------------------------------------------------------------
// Collection loading
// ---------------------------------------------------------------------------

/**
 * Fetches the authenticated user's sticker collection and updates state.
 *
 * Sets loading=true before the request and loading=false when it resolves
 * (either successfully or with an error).
 *
 * Requirement 3.1 — loads the user's collection after sign-in.
 */
async function loadCollection() {
  setState({ loading: true, error: null });
  try {
    const stickers = await getUserCollection();
    setState({ stickers, loading: false });
  } catch (err) {
    setState({ loading: false, error: err.message });
  }
}

// ---------------------------------------------------------------------------
// Quantity change with optimistic update
// ---------------------------------------------------------------------------

/**
 * Applies an optimistic quantity update locally, then persists it via the API.
 * On failure the local change is reverted and an error is surfaced in state.
 *
 * @param {string} stickerId
 * @param {number} delta  +1 or -1
 */
async function handleQuantityChange(stickerId, delta) {
  const sticker = state.stickers.find((s) => s.stickerId === stickerId);
  const previousQty = sticker ? sticker.quantity : 0;

  // Optimistically apply the change so the UI responds immediately.
  setQuantityOptimistic(stickerId, delta);

  try {
    await updateStickerQuantity(stickerId, delta);
  } catch (err) {
    // Revert the optimistic update and surface the error.
    revertQuantity(stickerId, previousQty);
    setState({ error: err.message });
  }
}

// ---------------------------------------------------------------------------
// Auth state listener
// ---------------------------------------------------------------------------

/**
 * Subscribes to Firebase auth state changes.
 *
 * Requirement 1.3 — on sign-in, loads the user's collection and renders the
 *   collection view.
 * Requirement 1.5 — on sign-out, resets state and renders the landing view.
 */
onAuthChange((user) => {
  if (user) {
    // User signed in — store the user object and load their collection.
    setState({ user });
    loadCollection();
  } else {
    // User signed out — reset all state to initial values.
    setState({
      user: null,
      stickers: [],
      loading: false,
      error: null,
    });
  }
});
