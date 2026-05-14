/**
 * filterBar.js — search input, section dropdown, and quantity toggles.
 * Browser ES module.
 */

/**
 * Derives the sorted unique section names from a sticker array.
 * Sections are ordered by their `sectionOrder` field.
 *
 * @param {StickerViewModel[]} stickers
 * @returns {string[]}
 */
function uniqueSections(stickers) {
  const seen = new Map(); // section → sectionOrder
  for (const s of stickers) {
    if (!seen.has(s.section)) {
      seen.set(s.section, s.sectionOrder);
    }
  }
  return [...seen.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
}

/**
 * Renders the filter bar HTML string.
 *
 * @param {StickerViewModel[]} stickers
 * @param {{ search: string, section: string, showMissing: boolean, showRepeated: boolean }} filter
 * @returns {string} HTML string
 */
export function filterBar(stickers, filter) {
  const { search = '', section = 'all', showMissing = false, showRepeated = false } = filter;
  const sections = uniqueSections(stickers);

  const sectionOptions = [
    `<option value="all"${section === 'all' ? ' selected' : ''}>All Sections</option>`,
    ...sections.map(
      (s) => `<option value="${escapeAttr(s)}"${section === s ? ' selected' : ''}>${escapeHtml(s)}</option>`
    ),
  ].join('\n      ');

  return `<div class="filter-bar" role="search" aria-label="Filter stickers">
  <input
    class="filter-bar__search"
    id="filter-search"
    type="search"
    placeholder="Search by number or player…"
    value="${escapeAttr(search)}"
    aria-label="Search stickers"
  />
  <select class="filter-bar__section" id="filter-section" aria-label="Filter by section">
    ${sectionOptions}
  </select>
  <label class="filter-bar__toggle">
    <input
      type="checkbox"
      id="filter-missing"
      ${showMissing ? 'checked' : ''}
    />
    Show only missing
  </label>
  <label class="filter-bar__toggle">
    <input
      type="checkbox"
      id="filter-repeated"
      ${showRepeated ? 'checked' : ''}
    />
    Show only repeated
  </label>
</div>`;
}

/**
 * Wires up event listeners on the filter bar controls.
 * Must be called after the filter bar HTML has been inserted into the DOM.
 *
 * @param {(patch: Partial<Filter>) => void} onFilterChange
 */
export function attachFilterHandlers(onFilterChange) {
  const searchEl = document.getElementById('filter-search');
  const sectionEl = document.getElementById('filter-section');
  const missingEl = document.getElementById('filter-missing');
  const repeatedEl = document.getElementById('filter-repeated');

  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      onFilterChange({ search: e.target.value });
    });
  }

  if (sectionEl) {
    sectionEl.addEventListener('change', (e) => {
      onFilterChange({ section: e.target.value });
    });
  }

  if (missingEl) {
    missingEl.addEventListener('change', (e) => {
      onFilterChange({ showMissing: e.target.checked });
    });
  }

  if (repeatedEl) {
    repeatedEl.addEventListener('change', (e) => {
      onFilterChange({ showRepeated: e.target.checked });
    });
  }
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
