/**
 * collectionView.js — main sticker list layout.
 * Browser ES module.
 *
 * Validates: Requirements 1.6, 3.3, 3.4, 7.1, 7.2, 7.6
 */

import { filterBar, attachFilterHandlers } from './filterBar.js';
import { progressBar } from './progressBar.js';
import { statsPanel } from './statsPanel.js';
import { stickerRow } from './stickerRow.js';
import { applyFilters, groupBySection } from '../utils.js';

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

/**
 * Renders the full collection view as an HTML string.
 *
 * @param {{
 *   user: { displayName: string, photoURL: string } | null,
 *   stickers: Array<Object>,
 *   loading: boolean,
 *   error: string | null,
 *   filter: { search: string, section: string, showMissing: boolean, showRepeated: boolean }
 * }} state
 * @returns {string} HTML string
 */
export function collectionView(state) {
  const { user, stickers, loading, error, filter } = state;

  const navHtml = _renderNav(user);
  const progressHtml = progressBar(stickers, loading);
  const statsHtml = statsPanel(stickers);
  const filterHtml = filterBar(stickers, filter);
  const bodyHtml = _renderBody(stickers, filter, loading, error);

  return `<div class="collection-view">
  <nav class="collection-view__nav" role="navigation" aria-label="Main navigation">
    ${navHtml}
  </nav>
  <main class="collection-view__main">
    ${progressHtml}
    ${statsHtml}
    ${filterHtml}
    <section class="collection-view__list-section" aria-label="Sticker list">
      ${bodyHtml}
    </section>
  </main>
</div>`;
}

// ---------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------

/**
 * Wires up all event listeners for the collection view.
 * Must be called after the collection view HTML has been inserted into the DOM.
 *
 * @param {() => void} onSignOut
 * @param {() => void} onRetry
 * @param {(patch: Object) => void} onFilterChange
 * @param {(stickerId: string, delta: number) => void} onQuantityChange
 */
export function attachCollectionHandlers(onSignOut, onRetry, onFilterChange, onQuantityChange) {
  // Sign-out button
  const signOutBtn = document.getElementById('btn-sign-out');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', onSignOut);
  }

  // Retry button (shown on error)
  const retryBtn = document.getElementById('btn-retry');
  if (retryBtn) {
    retryBtn.addEventListener('click', onRetry);
  }

  // Filter bar controls
  attachFilterHandlers(onFilterChange);

  // Quantity change — event delegation on the sticker list container
  const listContainer = document.getElementById('sticker-list');
  if (listContainer) {
    listContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delta]');
      if (!btn) return;
      const stickerId = btn.dataset.stickerId;
      const delta = Number(btn.dataset.delta);
      if (stickerId && (delta === 1 || delta === -1)) {
        onQuantityChange(stickerId, delta);
      }
    });
  }
}

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

/**
 * Renders the navigation bar with user avatar, display name, and sign-out button.
 *
 * @param {{ displayName: string, photoURL: string } | null} user
 * @returns {string} HTML string
 */
function _renderNav(user) {
  if (!user) {
    return `<div class="collection-view__nav-inner"></div>`;
  }

  const displayName = escapeHtml(user.displayName || 'User');
  const photoURL = escapeAttr(user.photoURL || '');
  const avatarHtml = photoURL
    ? `<img class="collection-view__avatar" src="${photoURL}" alt="${escapeAttr(user.displayName || 'User')} avatar" width="32" height="32" />`
    : `<span class="collection-view__avatar collection-view__avatar--placeholder" aria-hidden="true"></span>`;

  return `<div class="collection-view__nav-inner">
    <div class="collection-view__user">
      ${avatarHtml}
      <span class="collection-view__display-name">${displayName}</span>
    </div>
    <button
      class="collection-view__sign-out"
      id="btn-sign-out"
      type="button"
      aria-label="Sign out"
    >Sign out</button>
  </div>`;
}

/**
 * Renders the main body: loading skeleton, error state, or sticker list.
 *
 * @param {Array<Object>} stickers
 * @param {Object} filter
 * @param {boolean} loading
 * @param {string | null} error
 * @returns {string} HTML string
 */
function _renderBody(stickers, filter, loading, error) {
  if (loading) {
    return _renderSkeleton();
  }

  if (error) {
    return _renderError(error);
  }

  return _renderStickerList(stickers, filter);
}

/**
 * Renders 6 skeleton placeholder rows while loading.
 *
 * @returns {string} HTML string
 */
function _renderSkeleton() {
  const rows = Array.from({ length: 6 }, () =>
    `<div class="sticker-row skeleton" aria-hidden="true">
      <span class="sticker-row__number skeleton"></span>
      <span class="sticker-row__player skeleton"></span>
      <span class="sticker-row__section-badge skeleton"></span>
      <div class="sticker-row__qty skeleton"></div>
    </div>`
  ).join('\n');

  return `<div id="sticker-list" class="sticker-list sticker-list--loading" aria-busy="true" aria-label="Loading stickers">
  ${rows}
</div>`;
}

/**
 * Renders an error message with a retry button.
 *
 * @param {string} error
 * @returns {string} HTML string
 */
function _renderError(error) {
  return `<div class="collection-view__error" role="alert">
  <p class="collection-view__error-message">${escapeHtml(error)}</p>
  <button
    class="collection-view__retry-btn"
    id="btn-retry"
    type="button"
  >Retry</button>
</div>`;
}

/**
 * Renders the sticker list grouped by section with sticky section headers.
 *
 * @param {Array<Object>} stickers
 * @param {Object} filter
 * @returns {string} HTML string
 */
function _renderStickerList(stickers, filter) {
  const filtered = applyFilters(stickers, filter);
  const grouped = groupBySection(filtered);

  if (grouped.size === 0) {
    return `<div id="sticker-list" class="sticker-list sticker-list--empty">
  <p class="sticker-list__empty-message">No stickers match the current filters.</p>
</div>`;
  }

  const sectionsHtml = [];
  for (const [section, rows] of grouped) {
    const rowsHtml = rows.map((s) => stickerRow(s)).join('\n');
    sectionsHtml.push(
      `<div class="sticker-list__section" data-section="${escapeAttr(section)}">
    <h2 class="sticker-list__section-header">${escapeHtml(section)}</h2>
    ${rowsHtml}
  </div>`
    );
  }

  return `<div id="sticker-list" class="sticker-list">
  ${sectionsHtml.join('\n')}
</div>`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');
}
