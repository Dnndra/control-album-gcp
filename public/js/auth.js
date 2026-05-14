/**
 * auth.js — Firebase Auth helpers
 *
 * Uses the Firebase compat SDK (v10) loaded via CDN in index.html.
 * The global `firebase` object is initialised in app.js before this
 * module's exported functions are called.
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5
 */

/**
 * Sign in with Google using a popup flow.
 * Requirement 1.1, 1.2 — initiates Google OAuth sign-in.
 *
 * @returns {Promise<firebase.auth.UserCredential>}
 */
export async function signIn() {
  const provider = new firebase.auth.GoogleAuthProvider();
  return firebase.auth().signInWithPopup(provider);
}

/**
 * Sign the current user out.
 * Requirement 1.5 — signs the user out and clears the auth session.
 *
 * @returns {Promise<void>}
 */
export async function signOut() {
  return firebase.auth().signOut();
}

/**
 * Subscribe to auth state changes.
 * Requirement 1.3, 1.4 — notifies the app when the user signs in or out.
 *
 * @param {function(firebase.User|null): void} callback
 *   Called immediately with the current user (or null), then on every
 *   subsequent auth state change.
 * @returns {function(): void} Unsubscribe function.
 */
export function onAuthChange(callback) {
  return firebase.auth().onAuthStateChanged(callback);
}
