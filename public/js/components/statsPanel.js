/**
 * statsPanel.js — owned / missing / repeated counts.
 * Browser ES module.
 */

import { computeStats } from '../utils.js';

/**
 * Renders the stats panel HTML string.
 *
 * @param {StickerViewModel[]} stickers
 * @returns {string} HTML string
 */
export function statsPanel(stickers) {
  const { owned, missing, repeated } = computeStats(stickers);

  return `<div class="stats-panel" role="region" aria-label="Collection statistics">
  <div class="stats-panel__item">
    <span class="stats-panel__value">${owned}</span>
    <span class="stats-panel__label">Owned</span>
  </div>
  <div class="stats-panel__item">
    <span class="stats-panel__value">${missing}</span>
    <span class="stats-panel__label">Missing</span>
  </div>
  <div class="stats-panel__item">
    <span class="stats-panel__value">${repeated}</span>
    <span class="stats-panel__label">Repeated</span>
  </div>
</div>`;
}
