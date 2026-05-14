# Implementation Plan: FIFA World Cup 2026 Sticker Tracker

## Overview

Incremental implementation of the Firebase-backed SPA. Tasks follow the dependency order: project scaffold → seed data + Cloud Functions → frontend state/auth → UI components → filtering/stats → wiring and polish.

## Tasks

- [x] 1. Scaffold project structure and Firebase configuration
  - Create directory layout matching the design (`public/`, `functions/`, config files)
  - Create `firebase.json` with hosting and functions config pointing to `public/` and `functions/`
  - Create `.firebaserc` with project alias placeholder
  - Create `firestore.rules` denying all direct client reads/writes (all access via Functions)
  - Create `firestore.indexes.json` with empty indexes array
  - Create `functions/package.json` with `firebase-functions`, `firebase-admin` dependencies (Node.js 20)
  - Create `public/index.html` shell with Firebase SDK script tags and a single `<div id="app">`
  - _Requirements: 9.4_

- [x] 2. Build seed data and `seedStickers` Cloud Function
  - [x] 2.1 Create `functions/seedData/stickers.js` with the full 638-sticker array
    - Include Portada (A-1…A-6), Host Cities (H-1…H-16), and all 48 team blocks
    - Each entry: `{ number, section, player, sectionOrder }`
    - Adjust per-team counts so grand total equals exactly 638
    - _Requirements: 2.2, 2.4_
  - [x] 2.2 Implement `functions/seedStickers.js` callable function
    - Verify `context.auth`; throw `unauthenticated` if absent
    - Read existing sticker numbers from `stickers` collection
    - Write only new entries in Firestore batches of 500; skip duplicates by `number`
    - Return `{ created, skipped }`
    - _Requirements: 2.1, 2.3, 2.5_
  - [ ]* 2.3 Write unit tests for `seedStickers`
    - Test unauthenticated caller returns auth error
    - Test duplicate skipping logic
    - Test batch write count matches seed array length on empty DB
    - _Requirements: 2.3, 2.5_

- [x] 3. Implement `getUserCollection` Cloud Function
  - [x] 3.1 Implement `functions/getUserCollection.js`
    - Verify `context.auth`; throw `unauthenticated` if absent
    - Read all docs from `stickers` collection
    - Read all docs from `userCollections/{uid}/stickers`
    - Merge by `stickerId`, defaulting `quantity` to 0 for unowned stickers
    - Return `{ stickers: StickerViewModel[] }`
    - _Requirements: 3.1, 3.2, 3.5_
  - [ ]* 3.2 Write property test for `getUserCollection` merge logic
    - **Property 1: Merge completeness** — for any subset of user-owned stickers, the returned array always contains exactly 638 entries
    - **Validates: Requirements 3.2**
  - [ ]* 3.3 Write unit tests for `getUserCollection`
    - Test unauthenticated caller returns auth error
    - Test quantity defaults to 0 for stickers absent from UserCollection
    - Test owned sticker quantities are correctly merged
    - _Requirements: 3.1, 3.2, 3.5_

- [x] 4. Implement `updateStickerQuantity` Cloud Function
  - [x] 4.1 Implement `functions/updateStickerQuantity.js`
    - Verify `context.auth`; throw `unauthenticated` if absent
    - Validate `stickerId` (non-empty string) and `delta` (+1 or −1)
    - Use Firestore transaction: read current quantity, compute `max(0, qty + delta)`, write back
    - Set `updatedAt` to server timestamp on write
    - Return `{ quantity }` — new quantity after update
    - _Requirements: 4.5, 4.7, 4.8_
  - [ ]* 4.2 Write property test for quantity floor enforcement
    - **Property 2: Quantity non-negativity** — for any sequence of increment/decrement operations, quantity never goes below 0
    - **Validates: Requirements 4.4, 4.5**
  - [ ]* 4.3 Write unit tests for `updateStickerQuantity`
    - Test unauthenticated caller returns auth error
    - Test decrement at 0 stays at 0
    - Test increment increases quantity by 1
    - Test `updatedAt` is set on write
    - _Requirements: 4.5, 4.7, 4.8_
  - [x] 4.4 Export all functions from `functions/index.js`
    - Import and export `seedStickers`, `getUserCollection`, `updateStickerQuantity`
    - _Requirements: 2.1, 3.1, 4.5_

- [x] 5. Checkpoint — Ensure all Cloud Function tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement frontend state module and auth helpers
  - [x] 6.1 Create `public/js/state.js` with central state store
    - Define initial state shape: `{ user, stickers, loading, error, filter }`
    - Implement `setState(patch)` shallow merge helper
    - Implement `setQuantityOptimistic(stickerId, delta)` — mutates sticker quantity in state
    - Implement `revertQuantity(stickerId, previousQty)` — restores previous quantity
    - Each mutation calls `render()` after updating state
    - _Requirements: 4.2, 4.3, 4.6_
  - [x] 6.2 Create `public/js/auth.js` with Firebase Auth helpers
    - Implement `signIn()` using `signInWithPopup` with GoogleAuthProvider
    - Implement `signOut()` using Firebase `signOut`
    - Implement `onAuthChange(callback)` wrapping `onAuthStateChanged`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 6.3 Create `public/js/api.js` with callable function wrappers
    - Implement `getUserCollection()` → `Promise<StickerViewModel[]>`
    - Implement `updateStickerQuantity(stickerId, delta)` → `Promise<void>`
    - Implement `seedStickers()` → `Promise<{ created, skipped }>`
    - _Requirements: 3.1, 4.5_

- [x] 7. Implement utility functions
  - [x] 7.1 Create `public/js/utils.js`
    - Implement `applyFilters(stickers, filter)` — applies search, section, showMissing, showRepeated filters with AND logic (missing OR repeated when both toggles active)
    - Implement `groupBySection(stickers)` — returns `Map<string, StickerViewModel[]>` ordered by `sectionOrder`
    - Implement `computeStats(stickers)` — returns `{ owned, missing, repeated }`
    - Implement `computeProgress(stickers)` — returns `{ owned, total: 638, pct }` with pct rounded to one decimal
    - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  - [ ]* 7.2 Write property test for `applyFilters`
    - **Property 3: Filter subset invariant** — the filtered result is always a subset of the input stickers array
    - **Validates: Requirements 8.6**
  - [ ]* 7.3 Write property test for `computeStats`
    - **Property 4: Stats partition invariant** — `owned + missing` always equals total sticker count, and `repeated <= owned`
    - **Validates: Requirements 6.1, 6.2, 6.3**
  - [ ]* 7.4 Write property test for `computeProgress`
    - **Property 5: Progress consistency** — `computeProgress(stickers).owned` always equals `computeStats(stickers).owned`, and `pct` equals `(owned/638*100).toFixed(1)`
    - **Validates: Requirements 5.1, 5.2**
  - [ ]* 7.5 Write unit tests for `applyFilters`
    - Test case-insensitive search on `number` and `player`
    - Test section filter
    - Test showMissing and showRepeated toggles individually and combined (OR logic)
    - Test all filters cleared returns full list
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [x] 8. Implement UI components
  - [x] 8.1 Create `public/js/components/landingView.js`
    - Render sign-in screen with Google sign-in button
    - Attach click handler calling `auth.signIn()`; display error message on failure
    - _Requirements: 1.1, 1.2, 1.4_
  - [x] 8.2 Create `public/js/components/progressBar.js`
    - Render "X / 638" count and percentage (one decimal place)
    - Render skeleton placeholder when `state.loading` is true
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [x] 8.3 Create `public/js/components/statsPanel.js`
    - Render owned, missing, and repeated counts derived from `computeStats(state.stickers)`
    - Update reactively on every render call
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 8.4 Create `public/js/components/filterBar.js`
    - Render text search input, section dropdown (populated from unique sections in state), "Show only missing" toggle, "Show only repeated" toggle
    - On change, call `setState({ filter: { ...state.filter, [field]: value } })`
    - _Requirements: 8.1, 8.2, 8.3, 8.4_
  - [x] 8.5 Create `public/js/components/stickerRow.js`
    - Render sticker number, player name, section badge, quantity controls (−, count, +), and Repeated badge when quantity >= 2
    - Apply dimmed CSS class when quantity = 0; full opacity when quantity >= 1
    - Attach +/− click handlers that call `setQuantityOptimistic` then `api.updateStickerQuantity`; on error, call `revertQuantity` and show error toast
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6, 7.3, 7.4, 7.5_
  - [x] 8.6 Create `public/js/components/collectionView.js`
    - Render nav bar with user avatar, display name, and sign-out button
    - Render `filterBar`, `progressBar`, `statsPanel`
    - Render sticker list grouped by section using `groupBySection(applyFilters(...))`
    - Render sticky section headers
    - Render loading skeleton when `state.loading` is true
    - Render error message with retry button when `state.error` is set
    - _Requirements: 1.6, 3.3, 3.4, 7.1, 7.2, 7.6_

- [x] 9. Implement app entry point and render loop
  - Create `public/js/app.js`
  - Implement `render()` function that reads state and calls the appropriate view (`landingView` or `collectionView`) into `#app`
  - Wire `onAuthChange`: on sign-in, set `state.user`, call `getUserCollection`, populate `state.stickers`; on sign-out, reset state
  - Export `render` so state mutations can trigger re-renders
  - _Requirements: 1.3, 1.5, 3.1, 3.3, 3.4_

- [x] 10. Add CSS styling and responsive layout
  - Create `public/css/main.css`
  - Implement green and white football theme (CSS custom properties for colors)
  - Implement mobile-first responsive layout supporting 320px–1920px viewports
  - Style skeleton placeholders, dimmed sticker rows, section headers (sticky), Repeated badge, error toast, and loading states
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 11. Checkpoint — Ensure all tests pass and app renders correctly
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Integration wiring and final validation
  - [x] 12.1 Verify end-to-end data flow in `app.js`
    - Confirm auth state change triggers `getUserCollection` and populates stickers
    - Confirm optimistic updates and reverts work through the full state → render → API cycle
    - _Requirements: 3.1, 4.2, 4.3, 4.6_
  - [ ]* 12.2 Write integration tests for quantity update flow
    - Test optimistic increment → API success → state remains updated
    - Test optimistic increment → API failure → state reverts and error shown
    - _Requirements: 4.2, 4.3, 4.6_
  - [x] 12.3 Validate Firestore security rules
    - Confirm rules deny all direct client reads and writes to `stickers` and `userCollections`
    - _Requirements: 9.4_

- [x] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
