// updateStickerQuantity.js — Cloud Function: updates a sticker's quantity for the authenticated user
'use strict';

const functions = require('firebase-functions');
const admin = require('firebase-admin');

// Initialise Admin SDK only once (index.js may also call this)
if (!admin.apps.length) {
  admin.initializeApp();
}

/**
 * updateStickerQuantity — HTTPS Callable
 *
 * Applies a delta (+1 or -1) to the authenticated user's quantity for a given
 * sticker, enforcing a minimum of 0.  Uses a Firestore transaction to prevent
 * race conditions.
 *
 * @param {{ stickerId: string, delta: number }} data
 * @returns {{ quantity: number }} — new quantity after update
 *
 * Throws:
 *   unauthenticated  — if caller is not signed in (requirement 4.8)
 *   invalid-argument — if stickerId is not a non-empty string or delta is not +1/-1
 */
const updateStickerQuantity = functions.https.onCall(async (data, context) => {
  // 1. Auth guard — requirement 4.8
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'You must be signed in to update your collection.'
    );
  }

  const { stickerId, delta } = data;

  // 2. Validate inputs — requirement 4.5
  if (typeof stickerId !== 'string' || stickerId.trim() === '') {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'stickerId must be a non-empty string.'
    );
  }

  if (delta !== 1 && delta !== -1) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'delta must be +1 or -1.'
    );
  }

  const uid = context.auth.uid;
  const db = admin.firestore();
  const stickerRef = db
    .collection('userCollections')
    .doc(uid)
    .collection('stickers')
    .doc(stickerId);

  // 3. Firestore transaction: read → compute → write — requirements 4.5, 4.7
  const newQuantity = await db.runTransaction(async (transaction) => {
    const stickerSnap = await transaction.get(stickerRef);

    const currentQty = stickerSnap.exists ? (stickerSnap.data().quantity ?? 0) : 0;

    // Enforce minimum of 0
    const updatedQty = Math.max(0, currentQty + delta);

    transaction.set(
      stickerRef,
      {
        quantity: updatedQty,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return updatedQty;
  });

  // 4. Return new quantity — requirement 4.5
  return { quantity: newQuantity };
});

module.exports = updateStickerQuantity;
