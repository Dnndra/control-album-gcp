/**
 * utils.js — Filtering, grouping, and stats helpers.
 * Browser ES module — all functions are named exports.
 */

/**
 * Applies active filters to a sticker array.
 *
 * Filter logic (AND between all active filters):
 *  - search:       case-insensitive substring match on `number` OR `player`
 *  - section:      exact match on `section`, skipped when value is 'all'
 *  - showMissing:  quantity === 0
 *  - showRepeated: quantity >= 2
 *  - Both toggles: quantity === 0 OR quantity >= 2  (OR within the toggle group)
 *
 * @param {StickerViewModel[]} stickers
 * @param {{ search: string, section: string, showMissing: boolean, showRepeated: boolean }} filter
 * @returns {StickerViewModel[]}
 */
export function applyFilters(stickers, filter) {
  const { search, section, showMissing, showRepeated } = filter;
  const needle = search ? search.toLowerCase() : '';

  return stickers.filter((s) => {
    // --- text search ---
    if (needle) {
      const inNumber = s.number.toLowerCase().includes(needle);
      const inPlayer = s.player.toLowerCase().includes(needle);
      if (!inNumber && !inPlayer) return false;
    }

    // --- section filter ---
    if (section && section !== 'all') {
      if (s.section !== section) return false;
    }

    // --- quantity toggles ---
    if (showMissing && showRepeated) {
      // OR logic: show stickers that are missing OR repeated
      if (s.quantity !== 0 && s.quantity < 2) return false;
    } else if (showMissing) {
      if (s.quantity !== 0) return false;
    } else if (showRepeated) {
      if (s.quantity < 2) return false;
    }

    return true;
  });
}

/**
 * Groups stickers by section, ordering sections by `sectionOrder` (ascending)
 * and stickers within each section by `number` (lexicographic ascending).
 *
 * @param {StickerViewModel[]} stickers
 * @returns {Map<string, StickerViewModel[]>}
 */
export function groupBySection(stickers) {
  // Collect unique sections sorted by sectionOrder
  const sectionMeta = new Map(); // section name → sectionOrder
  for (const s of stickers) {
    if (!sectionMeta.has(s.section)) {
      sectionMeta.set(s.section, s.sectionOrder);
    }
  }

  const sortedSections = [...sectionMeta.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);

  // Build the result Map in section order
  const result = new Map();
  for (const section of sortedSections) {
    result.set(section, []);
  }

  // Bucket stickers into their section
  for (const s of stickers) {
    result.get(s.section).push(s);
  }

  // Sort stickers within each section by number
  for (const [, rows] of result) {
    rows.sort((a, b) => a.number.localeCompare(b.number));
  }

  return result;
}

/**
 * Computes owned / missing / repeated counts from a sticker array.
 *
 * @param {StickerViewModel[]} stickers
 * @returns {{ owned: number, missing: number, repeated: number }}
 */
export function computeStats(stickers) {
  let owned = 0;
  let missing = 0;
  let repeated = 0;

  for (const s of stickers) {
    if (s.quantity >= 1) owned++;
    if (s.quantity === 0) missing++;
    if (s.quantity >= 2) repeated++;
  }

  return { owned, missing, repeated };
}

/**
 * Computes progress against the full 638-sticker album.
 * `pct` is rounded to one decimal place (string, e.g. "42.3").
 *
 * @param {StickerViewModel[]} stickers
 * @returns {{ owned: number, total: 638, pct: string }}
 */
export function computeProgress(stickers) {
  const TOTAL = 638;
  let owned = 0;

  for (const s of stickers) {
    if (s.quantity >= 1) owned++;
  }

  const pct = (owned / TOTAL * 100).toFixed(1);
  return { owned, total: TOTAL, pct };
}
