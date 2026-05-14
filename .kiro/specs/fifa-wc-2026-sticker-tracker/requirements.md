# Requirements Document

## Introduction

A web application that allows users to track their FIFA World Cup 2026 Panini sticker album collection. Users sign in with Google, view the full catalog of 638 stickers grouped by section, and manage how many copies of each sticker they own. The app provides progress tracking, filtering, and stats. The backend is powered by Firebase (Hosting, Auth, Firestore, Cloud Functions).

## Glossary

- **App**: The FIFA World Cup 2026 sticker album tracker single-page web application.
- **User**: An authenticated person who has signed in via Google.
- **Sticker**: A single entry in the FIFA World Cup 2026 Panini album catalog, identified by a unique alphanumeric number (e.g. "MEX-3").
- **Catalog**: The global, read-only Firestore collection of all 638 stickers.
- **UserCollection**: The per-user Firestore subcollection (`userCollections/{userId}/stickers/{stickerId}`) storing quantity data.
- **Quantity**: The number of copies of a given sticker owned by the User (minimum 0).
- **Owned**: A sticker with Quantity >= 1.
- **Missing**: A sticker with Quantity = 0.
- **Repeated**: A sticker with Quantity >= 2.
- **Section**: A named grouping of stickers (e.g. "Portada", "México", "Grupo A").
- **Auth**: Firebase Authentication service.
- **Firestore**: Firebase Firestore database service.
- **Functions**: Firebase Cloud Functions (Node.js) backend.
- **Hosting**: Firebase Hosting service serving the frontend.
- **ProgressBar**: The UI component showing how many of the 638 stickers the User owns.
- **FilterBar**: The UI component providing search, section filter, and toggle filters.
- **StatsPanel**: The UI component showing total owned, missing, and repeated counts.

---

## Requirements

### Requirement 1: Google Authentication

**User Story:** As a visitor, I want to sign in with my Google account, so that my sticker collection is saved and accessible across devices.

#### Acceptance Criteria

1. THE App SHALL provide a Google sign-in button on the landing screen when no User is authenticated.
2. WHEN a visitor clicks the Google sign-in button, THE Auth SHALL initiate the Google OAuth sign-in flow.
3. WHEN Google sign-in succeeds, THE App SHALL display the main collection view for the authenticated User.
4. IF the Google sign-in flow fails, THEN THE App SHALL display an error message describing the failure.
5. WHEN an authenticated User clicks the sign-out button, THE Auth SHALL sign the User out and THE App SHALL return to the landing screen.
6. WHILE a User is authenticated, THE App SHALL display the User's display name and avatar in the navigation area.

---

### Requirement 2: Sticker Catalog Seeding

**User Story:** As an administrator, I want the sticker catalog pre-populated on deploy, so that all users see the same complete 638-sticker album.

#### Acceptance Criteria

1. THE Functions SHALL expose a callable `seedStickers` function that populates the Catalog in Firestore.
2. WHEN `seedStickers` is invoked, THE Functions SHALL write all 638 stickers to the `stickers` collection, each with fields: `number` (string), `section` (string), `player` (string), and `sectionOrder` (number).
3. WHEN `seedStickers` is invoked and stickers already exist, THE Functions SHALL skip writing duplicate entries identified by `number`.
4. THE Catalog SHALL include the following sections and sticker ranges:
   - Portada (A): A-1 to A-6 (6 stickers)
   - Host Cities (H): H-1 to H-16 (16 stickers)
   - Group A–F teams: each of the 48 qualified teams receives stickers covering the squad, team photo, and badge (~18 stickers per team, totalling 616 stickers across groups)
   - Total stickers across all sections: 638
5. IF `seedStickers` is called by an unauthenticated caller, THEN THE Functions SHALL return an authorization error.

---

### Requirement 3: Load User Collection

**User Story:** As a User, I want to see my full sticker collection merged with the catalog on page load, so that I can immediately view my progress.

#### Acceptance Criteria

1. WHEN an authenticated User opens the App, THE Functions SHALL expose a callable `getUserCollection` function that returns all 638 Catalog stickers merged with the User's Quantity for each sticker.
2. WHEN `getUserCollection` is called, THE Functions SHALL return each sticker with fields: `stickerId`, `number`, `section`, `player`, `sectionOrder`, and `quantity` (defaulting to 0 for stickers not in the UserCollection).
3. WHILE the App is fetching the collection, THE App SHALL display a loading skeleton in place of the sticker list.
4. IF `getUserCollection` returns an error, THEN THE App SHALL display an error message and a retry button.
5. IF `getUserCollection` is called by an unauthenticated caller, THEN THE Functions SHALL return an authorization error.

---

### Requirement 4: Quantity Management

**User Story:** As a User, I want to increment or decrement the quantity of each sticker I own, so that I can accurately track duplicates and missing stickers.

#### Acceptance Criteria

1. THE App SHALL display a decrement button (−), a quantity count, and an increment button (+) for each sticker row.
2. WHEN a User clicks the increment button for a sticker, THE App SHALL optimistically increase the displayed Quantity by 1 before the server responds.
3. WHEN a User clicks the decrement button for a sticker with Quantity >= 1, THE App SHALL optimistically decrease the displayed Quantity by 1 before the server responds.
4. IF a User clicks the decrement button for a sticker with Quantity = 0, THEN THE App SHALL take no action.
5. WHEN a quantity change is triggered, THE Functions SHALL expose a callable `updateStickerQuantity(stickerId, delta)` function that applies the delta to the User's sticker Quantity in Firestore, enforcing a minimum of 0.
6. IF `updateStickerQuantity` returns an error, THEN THE App SHALL revert the optimistic quantity change and display an error notification.
7. WHEN `updateStickerQuantity` succeeds, THE Functions SHALL update the `updatedAt` timestamp field in the UserCollection document.
8. IF `updateStickerQuantity` is called by an unauthenticated caller, THEN THE Functions SHALL return an authorization error.

---

### Requirement 5: Progress Tracking

**User Story:** As a User, I want to see a progress bar showing how many of the 638 stickers I own, so that I can track my album completion.

#### Acceptance Criteria

1. THE ProgressBar SHALL display the count of Owned stickers (Quantity >= 1) out of 638 in the format "X / 638".
2. THE ProgressBar SHALL display the completion percentage rounded to one decimal place.
3. WHEN the User's Quantity for any sticker changes, THE ProgressBar SHALL update to reflect the new owned count without requiring a page reload.
4. WHILE the collection is loading, THE ProgressBar SHALL display a skeleton placeholder.

---

### Requirement 6: Stats Summary

**User Story:** As a User, I want to see a summary of my owned, missing, and repeated stickers, so that I can understand my collection status at a glance.

#### Acceptance Criteria

1. THE StatsPanel SHALL display the total count of Owned stickers (Quantity >= 1).
2. THE StatsPanel SHALL display the total count of Missing stickers (Quantity = 0).
3. THE StatsPanel SHALL display the total count of Repeated stickers (Quantity >= 2).
4. WHEN the User's Quantity for any sticker changes, THE StatsPanel SHALL update all three counts without requiring a page reload.

---

### Requirement 7: Sticker List Display

**User Story:** As a User, I want to browse all stickers grouped by section with clear visual indicators, so that I can easily find and manage specific stickers.

#### Acceptance Criteria

1. THE App SHALL display stickers grouped by Section, ordered by `sectionOrder`.
2. THE App SHALL render a sticky section header for each Section that remains visible while the User scrolls through that section's stickers.
3. WHEN displaying a sticker row, THE App SHALL show the sticker `number`, `player` name, a section badge, the Quantity controls, and a Repeated badge when Quantity >= 2.
4. WHILE a sticker has Quantity = 0, THE App SHALL render that sticker row with a visually dimmed style.
5. WHILE a sticker has Quantity >= 1, THE App SHALL render that sticker row with full opacity.
6. THE App SHALL display stickers within each Section ordered by their `number` field.

---

### Requirement 8: Filtering and Search

**User Story:** As a User, I want to filter and search the sticker list, so that I can quickly find specific stickers or focus on missing or repeated ones.

#### Acceptance Criteria

1. THE FilterBar SHALL provide a text input that filters the sticker list to rows where the `number` or `player` field contains the search string (case-insensitive).
2. THE FilterBar SHALL provide a dropdown listing all Sections plus an "All Sections" option, filtering the sticker list to the selected Section when a specific Section is chosen.
3. THE FilterBar SHALL provide a "Show only missing" toggle that, when active, filters the sticker list to Missing stickers only.
4. THE FilterBar SHALL provide a "Show only repeated" toggle that, when active, filters the sticker list to Repeated stickers only.
5. WHEN both "Show only missing" and "Show only repeated" toggles are active simultaneously, THE App SHALL treat the filter as "show only missing OR repeated" (i.e. stickers with Quantity = 0 or Quantity >= 2).
6. WHEN any filter is active, THE App SHALL apply all active filters simultaneously (AND logic between search/section and the quantity toggles per criterion 5).
7. WHEN all filters are cleared, THE App SHALL display the full sticker list grouped by Section.

---

### Requirement 9: Responsive Design and Visual Theme

**User Story:** As a User, I want the app to look clean and work well on both desktop and mobile, so that I can manage my collection from any device.

#### Acceptance Criteria

1. THE App SHALL use a green and white color scheme consistent with a football theme.
2. THE App SHALL render correctly and be fully usable on viewport widths from 320px to 1920px.
3. THE App SHALL use a mobile-first responsive layout that adapts the sticker list and controls for small screens.
4. THE App SHALL be served via Firebase Hosting over HTTPS.
