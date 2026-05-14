// getUserCollection.js — Cloud Function: returns merged sticker catalog + user quantities
'use strict';

const functions = require('firebase-functions');
const admin = require('firebase-admin');

// Initialise Admin SDK only once (index.js may also call this)
if (!admin.apps.length) {
  admin.initializeApp();
}

/**
 * getUserCollection — HTTPS Callable
 *
 * Returns all stickers from the global catalog merged with the authenticated
 * user's per-sticker quantities.  Stickers absent from the user's collection
 * default to quantity 0.
 *
 * @returns {{ stickers: StickerViewModel[] }}
 *
 * StickerViewModel {
 *   stickerId:    string   // Firestore document ID
 *   number:       string
 *   section:      string
 *   player:       string
 *   sectionOrder: number
 *   quantity:     number   // 0 if not owned
 * }
 */
const getUserCollection = functions.https.onCall(async (data, context) => {
  // 1. Auth guard — requirement 3.5
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'You must be signed in to access your collection.'
    );
  }

  const uid = context.auth.uid;
  const db = admin.firestore();

  // 2. Read global sticker catalog — requirement 3.1
  const catalogSnap = await db.collection('stickers').get();

  // 3. Read user's owned stickers — requirement 3.1
  const userStickersSnap = await db
    .collection('userCollections')
    .doc(uid)
    .collection('stickers')
    .get();

  // Build a lookup map: stickerId → quantity
  const userQuantities = {};
  userStickersSnap.forEach((doc) => {
    userQuantities[doc.id] = doc.data().quantity ?? 0;
  });

  // 4. Merge catalog with user quantities — requirement 3.2
  const stickers = catalogSnap.docs.map((doc) => {
    const { number, section, player, sectionOrder } = doc.data();
    return {
      stickerId: doc.id,
      number,
      section,
      player,
      sectionOrder,
      quantity: userQuantities[doc.id] ?? 0, // default 0 for unowned stickers
    };
  });

  // 5. Return merged collection — requirement 3.1
  return { stickers };
});

module.exports = getUserCollection;
