/**
 * progressBar.js — X / 638 progress component.
 * Browser ES module.
 */

import { computeProgress } from '../utils.js';

/**
 * Renders the progress bar HTML string.
 *
 * @param {StickerViewModel[]} stickers
 * @param {boolean} loading
 * @returns {string} HTML string
 */
export function progressBar(stickers, loading) {
  if (loading) {
    return `<div class="progress-bar progress-bar--skeleton" aria-busy="true">
  <div class="progress-bar__skeleton-text skeleton"></div>
  <div class="progress-bar__track">
    <div class="progress-bar__fill skeleton"></div>
  </div>
</div>`;
  }

  const { owned, total, pct } = computeProgress(stickers);

  return `<div class="progress-bar" role="region" aria-label="Collection progress">
  <div class="progress-bar__label">${owned} / ${total} <span class="progress-bar__pct">(${pct}%)</span></div>
  <div class="progress-bar__track" role="progressbar" aria-valuenow="${owned}" aria-valuemin="0" aria-valuemax="${total}" aria-label="${pct}% complete">
    <div class="progress-bar__fill" style="width: ${pct}%"></div>
  </div>
</div>`;
}
