# Design Document: FIFA World Cup 2026 Sticker Tracker

## Overview

A single-page web application (SPA) that lets authenticated users track their Panini FIFA World Cup 2026 sticker album. Users sign in with Google, browse all 638 stickers grouped by section, and increment/decrement per-sticker quantities. Progress, stats, and filters update in real time without page reloads.

The stack is entirely Firebase-based:

- **Frontend**: Vanilla JS/HTML/CSS SPA served from Firebase Hosting
- **Auth**: Firebase Authentication (Google sign-in only)
- **Database**: Cloud Firestore
- **Backend**: Firebase Cloud Functions (Node.js 20)
- **Hosting**: Firebase Hosting (single-origin, HTTPS)

No frontend framework is used. State is managed in a plain JS module. DOM updates are driven by a lightweight render loop triggered by state mutations.

---

## Architecture

```mermaid
graph TD
    Browser["Browser (Vanilla JS SPA)"]
    Hosting["Firebase Hosting"]
    Auth["Firebase Auth (Google)"]
    Functions["Cloud Functions (Node.js)"]
    Firestore["Cloud Firestore"]

    Browser -->|"static assets"| Hosting
    Browser -->|"signInWithPopup / signOut"| Auth
    Browser -->|"httpsCallable: getUserCollection"| Functions
    Browser -->|"httpsCallable: updateStickerQuantity"| Functions
    Functions -->|"read/write"| Firestore
    Auth -->|"ID token verified by"| Functions
```

All Firestore reads and writes from the client are **prohibited** by security rules. The client only calls Cloud Functions, which verify the caller's Firebase ID token and perform all Firestore operations server-side. This keeps the security boundary clean and prevents clients from reading other users' data.

### Request Flow

1. User signs in → Firebase Auth issues an ID token stored in the SDK.
2. App calls `getUserCollection` callable → Functions verifies token, reads Firestore, returns merged array.
3. User clicks +/− → App applies optimistic update to local state → calls `updateStickerQuantity` callable → on success, no-op; on failure, reverts local state and shows error toast.

---

## Components and Interfaces

### Project Structure

```
/
├── public/                        # Firebase Hosting root
│   ├── index.html
│   ├── css/
│   │   └── main.css
│   └── js/
│       ├── app.js                 # Entry point, router, auth listener
│       ├── state.js               # Central state store + mutation helpers
│       ├── api.js                 # Wrappers around Firebase callable functions
│       ├── auth.js                # Auth helpers (signIn, signOut, onAuthChange)
│       ├── components/
│       │   ├── landingView.js     # Sign-in screen
│       │   ├── collectionView.js  # Main sticker list + layout
│       │   ├── stickerRow.js      # Single sticker row renderer
│       │   ├── filterBar.js       # Search + section dropdown + toggles
│       │   ├── progressBar.js     # X / 638 progress component
│       │   └── statsPanel.js      # Owned / Missing / Repeated counts
│       └── utils.js               # Filtering logic, formatting helpers
├── functions/
│   ├── package.json
│   ├── index.js                   # Exports all callable functions
│   ├── getUserCollection.js
│   ├── updateStickerQuantity.js
│   ├── seedStickers.js
│   └── seedData/
│       └── stickers.js            # 638-sticker seed array
├── firestore.rules
├── firestore.indexes.json
├── firebase.json
└── .firebaserc
```

### Frontend Component Interfaces

#### `state.js` — Central State Store

```js
// Shape of the global state object
const state = {
  user: null,              // Firebase User object or null
  stickers: [],            // Array<StickerViewModel> — merged catalog + quantities
  loading: false,          // true while getUserCollection is in-flight
  error: null,             // string | null — last error message
  filter: {
    search: '',            // text search string
    section: 'all',        // section name or 'all'
    showMissing: false,
    showRepeated: false,
  },
};

// Mutation helpers (each calls render() after updating state)
setState(patch)            // shallow merge patch into state
setQuantityOptimistic(stickerId, delta)   // apply delta locally
revertQuantity(stickerId, previousQty)   // undo optimistic update
```

#### `api.js` — Cloud Function Wrappers

```js
getUserCollection()        // → Promise<StickerViewModel[]>
updateStickerQuantity(stickerId, delta)  // → Promise<void>
seedStickers()             // → Promise<{ created, skipped }>
```

#### `utils.js` — Filtering

```js
// Returns filtered + grouped stickers based on current filter state
applyFilters(stickers, filter)  // → Array<StickerViewModel>
groupBySection(stickers)        // → Map<string, StickerViewModel[]>
computeStats(stickers)          // → { owned, missing, repeated }
computeProgress(stickers)       // → { owned, total: 638, pct: string }
```

### Cloud Function Interfaces

All functions are Firebase HTTPS Callable (v2). Each verifies `context.auth` and throws `unauthenticated` if absent.

#### `getUserCollection(data, context)`
- **Input**: none
- **Output**: `{ stickers: StickerViewModel[] }`
- **Logic**: Reads all docs from `stickers` collection, reads all docs from `userCollections/{uid}/stickers`, merges by `stickerId`, fills missing quantities with 0.

#### `updateStickerQuantity({ stickerId, delta }, context)`
- **Input**: `stickerId: string`, `delta: number` (+1 or −1)
- **Output**: `{ quantity: number }` — new quantity after update
- **Logic**: Uses Firestore transaction to read current quantity, compute `max(0, qty + delta)`, write back. Sets `updatedAt` to server timestamp.

#### `seedStickers(data, context)`
- **Input**: none
- **Output**: `{ created: number, skipped: number }`
- **Logic**: Reads existing sticker numbers, writes only new ones in batches of 500. Requires authenticated caller (admin check can be added via custom claims).

---

## Data Models

### Firestore Collections

```
stickers/                          # Global catalog (read-only after seed)
  {stickerId}/
    number:       string           # e.g. "MEX-3", "A-1", "H-7"
    section:      string           # e.g. "México", "Portada", "Host Cities"
    player:       string           # e.g. "Guillermo Ochoa" or "Album Cover 1"
    sectionOrder: number           # sort key for section grouping (0-based)

userCollections/                   # Per-user data
  {userId}/
    stickers/                      # Subcollection
      {stickerId}/
        quantity:   number         # >= 0
        updatedAt:  timestamp
```

### StickerViewModel (client-side / function return type)

```ts
interface StickerViewModel {
  stickerId:    string;   // Firestore document ID (same as sticker number)
  number:       string;   // Display number, e.g. "MEX-3"
  section:      string;
  player:       string;
  sectionOrder: number;
  quantity:     number;   // 0 if not in UserCollection
}
```

### Seed Data Structure

The seed array in `functions/seedData/stickers.js` is a flat JS array of objects matching the `stickers` collection schema. The `stickerId` / document ID equals the `number` field (URL-safe alphanumeric).

Section layout:

| Section | Code prefix | Count | sectionOrder |
|---|---|---|---|
| Portada | A | 6 | 0 |
| Host Cities | H | 16 | 1 |
| Group A – Team 1 | e.g. USA | ~18 | 2 |
| Group A – Team 2 | e.g. CAN | ~18 | 3 |
| … | … | … | … |
| Group F – Team 8 | … | ~18 | 49 |

Each team block of ~18 stickers covers:
- 1 team badge sticker (e.g. `MEX-B`)
- 1 team photo sticker (e.g. `MEX-T`)
- 16 player stickers (e.g. `MEX-1` … `MEX-16`)

Total: 6 + 16 + (48 × 13.25 avg) ≈ 638. The exact per-team count is adjusted so the grand total equals exactly 638.

### Firestore Indexes

No composite indexes are required. All queries are single-collection scans (no `where` + `orderBy` combos that would need an index). Sorting and filtering happen in the Cloud Function / client after fetching all docs.

---
