/**
 * api.js — Firebase callable function wrappers
 *
 * Uses the Firebase compat SDK v10 loaded via CDN (window.firebase).
 * All three functions are named exports for use by other ES modules.
 */

const functions = firebase.functions();

/**
 * Fetches the authenticated user's sticker collection merged with the
 * global catalog.
 *
 * Validates: Requirements 3.1
 *
 * @returns {Promise<StickerViewModel[]>}
 */
export async function getUserCollection() {
  const fn = functions.httpsCallable('getUserCollection');
  const result = await fn();
  return result.data.stickers;
}

/**
 * Increments or decrements the quantity of a single sticker.
 * The caller is responsible for applying optimistic state updates before
 * calling this function and reverting on failure.
 *
 * Validates: Requirements 4.5
 *
 * @param {string} stickerId
 * @param {number} delta  +1 or -1
 * @returns {Promise<void>}
 */
export async function updateStickerQuantity(stickerId, delta) {
  const fn = functions.httpsCallable('updateStickerQuantity');
  await fn({ stickerId, delta });
}

/**
 * Seeds the global sticker catalog with the 638 predefined stickers.
 * Already-existing stickers are skipped.
 *
 * @returns {Promise<{ created: number, skipped: number }>}
 */
export async function seedStickers() {
  const fn = functions.httpsCallable('seedStickers');
  const result = await fn();
  return result.data;
}
