/**
 * landingView.js — Sign-in screen component
 *
 * Renders a centered card with a title, subtitle, and Google sign-in button.
 * After the HTML is injected into #app, attachLandingHandlers() wires up the
 * click handler and error display.
 *
 * Validates: Requirements 1.1, 1.2, 1.4
 */

import { signIn } from '../auth.js';

/**
 * Returns the HTML string for the landing / sign-in screen.
 * The caller (render loop in app.js) injects this into #app.
 *
 * @returns {string}
 */
export function landingView() {
  return `
    <div class="landing">
      <div class="landing-card">
        <div class="landing-logo" aria-hidden="true">⚽</div>
        <h1 class="landing-title">FIFA World Cup 2026</h1>
        <p class="landing-subtitle">Track your Panini sticker album collection</p>
        <button id="btn-sign-in" class="btn-google" type="button">
          <svg class="btn-google__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            <path fill="none" d="M0 0h48v48H0z"/>
          </svg>
          Sign in with Google
        </button>
        <p id="landing-error" class="landing-error" role="alert" aria-live="polite"></p>
      </div>
    </div>
  `;
}

/**
 * Attaches the sign-in click handler after landingView HTML has been
 * injected into the DOM.
 *
 * Call this immediately after setting innerHTML / insertAdjacentHTML.
 *
 * Requirement 1.2 — clicking the button initiates Google OAuth sign-in.
 * Requirement 1.4 — on failure, an error message is shown in the UI.
 */
export function attachLandingHandlers() {
  const btn = document.getElementById('btn-sign-in');
  const errorEl = document.getElementById('landing-error');

  if (!btn) return;

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    errorEl.textContent = '';

    try {
      await signIn();
      // On success the auth state change in app.js will trigger a re-render
      // to the collection view — no further action needed here.
    } catch (err) {
      // Requirement 1.4 — display the error message in the UI.
      errorEl.textContent = err.message || 'Sign-in failed. Please try again.';
      btn.disabled = false;
    }
  });
}
