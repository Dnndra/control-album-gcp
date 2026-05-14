// seedStickers.js — Firebase Cloud Functions v1 callable
// Seeds the `stickers` Firestore collection from the local seed array.
// Skips documents that already exist (by sticker number / document ID).
// Returns { created, skipped }.

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const stickers = require('./seedData/stickers');

// Initialise the Admin SDK only once across all functions in the same process.
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Callable: seedStickers
 *
 * Requires an authenticated caller. Reads the existing sticker numbers from
 * the `stickers` collection, then writes only the entries that are not yet
 * present, using Firestore batches of up to 500 operations each.
 *
 * @returns {{ created: number, skipped: number }}
 */
const seedStickers = functions.https.onCall(async (_data, context) => {
  // 1. Auth guard
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'You must be signed in to seed stickers.'
    );
  }

  // 2. Read existing sticker numbers from Firestore
  const snapshot = await db.collection('stickers').get();
  const existingNumbers = new Set(snapshot.docs.map((doc) => doc.id));

  // 3. Partition seed data into new vs. duplicate entries
  const toCreate = stickers.filter((s) => !existingNumbers.has(s.number));
  const skipped = stickers.length - toCreate.length;

  // 4. Write new entries in batches of 500 (Firestore batch limit)
  const BATCH_SIZE = 500;
  for (let i = 0; i < toCreate.length; i += BATCH_SIZE) {
    const batch = db.batch();
    const chunk = toCreate.slice(i, i + BATCH_SIZE);

    for (const sticker of chunk) {
      const ref = db.collection('stickers').doc(sticker.number);
      batch.set(ref, {
        number: sticker.number,
        section: sticker.section,
        player: sticker.player,
        sectionOrder: sticker.sectionOrder,
      });
    }

    await batch.commit();
  }

  // 5. Return summary
  return { created: toCreate.length, skipped };
});

module.exports = seedStickers;
