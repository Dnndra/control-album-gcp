// stickers.js — MVP seed array for FIFA World Cup 2026
// Minimal representative sample covering the data structure:
//   - Portada:     A-1 … A-6  (6 stickers, sectionOrder: 0)
//   - Host Cities: H-1 … H-4  (4 stickers, sectionOrder: 1)
//   - México:      MEX-B, MEX-T, MEX-1  (3 stickers, sectionOrder: 2)
//   - USA:         USA-B, USA-T, USA-1  (3 stickers, sectionOrder: 3)
// Total: 16 stickers
//
// Each entry: { number, section, player, sectionOrder }
// The document ID in Firestore equals the `number` field.

const stickers = [
  // ─── PORTADA (sectionOrder: 0) ───────────────────────────────────────────
  { number: 'A-1', section: 'Portada', player: 'Album Cover 1', sectionOrder: 0 },
  { number: 'A-2', section: 'Portada', player: 'Album Cover 2', sectionOrder: 0 },
  { number: 'A-3', section: 'Portada', player: 'Album Cover 3', sectionOrder: 0 },
  { number: 'A-4', section: 'Portada', player: 'Album Cover 4', sectionOrder: 0 },
  { number: 'A-5', section: 'Portada', player: 'Album Cover 5', sectionOrder: 0 },
  { number: 'A-6', section: 'Portada', player: 'Album Cover 6', sectionOrder: 0 },

  // ─── HOST CITIES (sectionOrder: 1) ───────────────────────────────────────
  { number: 'H-1', section: 'Host Cities', player: 'New York / New Jersey', sectionOrder: 1 },
  { number: 'H-2', section: 'Host Cities', player: 'Los Angeles',           sectionOrder: 1 },
  { number: 'H-3', section: 'Host Cities', player: 'Dallas',                sectionOrder: 1 },
  { number: 'H-4', section: 'Host Cities', player: 'San Francisco Bay Area',sectionOrder: 1 },

  // ─── MÉXICO (sectionOrder: 2) ────────────────────────────────────────────
  { number: 'MEX-B', section: 'México', player: 'Team Badge',      sectionOrder: 2 },
  { number: 'MEX-T', section: 'México', player: 'Team Photo',      sectionOrder: 2 },
  { number: 'MEX-1', section: 'México', player: 'Guillermo Ochoa', sectionOrder: 2 },

  // ─── USA (sectionOrder: 3) ───────────────────────────────────────────────
  { number: 'USA-B', section: 'USA', player: 'Team Badge',      sectionOrder: 3 },
  { number: 'USA-T', section: 'USA', player: 'Team Photo',      sectionOrder: 3 },
  { number: 'USA-1', section: 'USA', player: 'Matt Turner',     sectionOrder: 3 },
];

module.exports = stickers;
