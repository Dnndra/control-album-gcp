/**
 * stickerRow.js — single sticker row renderer.
 * Browser ES module.
 *
 * Event handling is intentionally omitted here; the parent (collectionView)
 * uses event delegation on +/− buttons via data-sticker-id and data-delta.
 */

/**
 * Renders a single sticker row as an HTML string.
 *
 * @param {{ stickerId: string, number: string, player: string, section: string, quantity: number }} sticker
 * @returns {string} HTML string
 */
export function stickerRow(sticker) {
  const { stickerId, number, player, section, quantity } = sticker;
  const dimmed = quantity === 0 ? ' sticker-row--dimmed' : '';
  const repeatedBadge = quantity >= 2
    ? `<span class="sticker-row__badge sticker-row__badge--repeated">Repeated</span>`
    : '';
  const decrementDisabled = quantity === 0 ? ' disabled aria-disabled="true"' : '';

  return `<div class="sticker-row${dimmed}" data-sticker-id="${escapeAttr(stickerId)}">
  <span class="sticker-row__number">${escapeHtml(number)}</span>
  <span class="sticker-row__player">${escapeHtml(player)}</span>
  <span class="sticker-row__section-badge">${escapeHtml(section)}</span>
  <div class="sticker-row__qty" role="group" aria-label="Quantity for ${escapeAttr(player)}">
    <button
      class="sticker-row__btn sticker-row__btn--decrement"
      data-sticker-id="${escapeAttr(stickerId)}"
      data-delta="-1"
      aria-label="Decrease quantity of ${escapeAttr(player)}"
      ${decrementDisabled}
    >−</button>
    <span class="sticker-row__count" aria-live="polite">${quantity}</span>
    <button
      class="sticker-row__btn sticker-row__btn--increment"
      data-sticker-id="${escapeAttr(stickerId)}"
      data-delta="1"
      aria-label="Increase quantity of ${escapeAttr(player)}"
    >+</button>
  </div>
  ${repeatedBadge}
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
