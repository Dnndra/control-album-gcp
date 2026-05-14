// index.js — entry point for Firebase Cloud Functions
// Initialises the Admin SDK once and exports all callable functions.
'use strict';

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

exports.seedStickers = require('./seedStickers');
exports.getUserCollection = require('./getUserCollection');
exports.updateStickerQuantity = require('./updateStickerQuantity');
