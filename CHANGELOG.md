# Rewardly Extension — Changelog

All notable changes to the Rewardly browser extension.

---

## [0.3.0] - 2026-03-21 (Day 3)

### Added
- **Checkout Detection System**
  - URL pattern matching (10 patterns: /checkout, /cart, /payment, etc.)
  - DOM element detection (credit card inputs, payment iframes)
  - Cart total parsing from common selectors
  - Checkout context object: `{ isCheckout, cartTotal }`

- **Dual-Mode Popup**
  - Normal page mode: 320px compact badge
  - Checkout mode: 360px prominent card with:
    - "💰 Checkout detected" badge
    - Earn rate breakdown ("5x points = 10.5¢/$ back")
    - Savings estimate ("Earn $4.20 on this $40 purchase")
  - Smooth slide-in animation (300ms)

- **Dismiss & Blacklist**
  - "×" button to dismiss current page
  - "Don't show on this site" → permanent blacklist
  - Auto-hide after 10 seconds
  - Smooth fade-out animation (300ms)
  - Blacklist persists via chrome.storage.sync
  - Subdomain matching (shop.example.com matches example.com)

- **Settings/Options Page**
  - Enable/disable toggle
  - "Show only on checkout pages" mode
  - Blacklist management (view/remove sites)
  - Card management link
  - About section (links to rewardly.ca)
  - iOS-style toggle switches
  - Dark mode support

- **Extension Badge**
  - Shows card abbreviation (e.g., "AC" for Amex Cobalt)
  - Color-coded by savings potential:
    - 🟢 Green (≥5%): high savings
    - 🟡 Yellow (2-4.9%): medium savings
    - ⚪ Gray (<2%): low savings
  - Per-tab badge updates
  - Clears on tab close/navigation

- **Dark Mode Support**
  - Auto-detects via `prefers-color-scheme: dark`
  - Applies to: popup, settings page
  - Custom color palette for dark backgrounds

- **Test Suite Expansion**
  - `tests/checkout.test.js`: 36 unit tests
  - `tests/integration-day3.test.js`: 21 integration tests
  - Total: 94 tests passing (Day 1-3 combined)

### Changed
- `content-script.js`: Now 770 lines (enhanced popup logic)
- `background/service-worker.js`: Added badge update handlers
- `manifest.json`: Added `options_page` field

### Fixed
- Popup now respects user settings (enabled/disabled, checkout-only)
- Blacklisted sites are properly excluded from popup display

---

## [0.2.0] - 2026-03-20 (Day 2)

### Added
- **Merchant Detection**
  - 240 Canadian merchant mappings
  - 10 categories: groceries, gas, dining, drugstore, travel, general, transit, streaming, entertainment, recurring
  - Domain-to-category mapping
  - Subdomain handling (shop.loblaws.ca → loblaws.ca)

- **Best Card Algorithm**
  - Ranks user's cards by effective cashback for merchant category
  - Tie-breaker: lower annual fee wins
  - Fallback to "general" category if merchant not recognized

- **Floating Popup**
  - Appears on merchant pages
  - Shows: best card, cashback %, issuer
  - "See all cards" expansion
  - Bottom-right positioning
  - Non-intrusive shadow

- **Background Service Worker**
  - Data sync from rewardly.ca API
  - Cache invalidation (24-hour TTL)
  - Fallback to bundled data if API fails

- **Test Suite**
  - `tests/merchants.test.js`: 13 tests
  - `tests/best-card.test.js`: 16 tests
  - `tests/integration-day2.test.js`: Integration tests

### Changed
- `data/merchants.json`: Now 240 merchants (was 0)
- `lib/best-card.js`: Complete ranking algorithm

---

## [0.1.0] - 2026-03-19 (Day 1)

### Added
- **Extension Scaffold**
  - Chrome Manifest V3
  - Background service worker
  - Content script (injected on all pages)
  - Popup UI
  - Onboarding flow (placeholder)

- **Card Database**
  - 47 Canadian credit cards
  - Major issuers: RBC, TD, CIBC, Scotiabank, BMO, Amex, Tangerine, Rogers
  - Per-card data:
    - Name, issuer, network, annual fee
    - Category earn rates (groceries, gas, dining, etc.)
    - Point valuations (cents per point)
    - Effective cashback calculations

- **Card Wallet UI**
  - User can select "I have these cards"
  - Searchable card picker
  - Persistent storage via chrome.storage.sync
  - Basic popup showing user's cards

- **Data Structure**
  - `cards.json`: 47 cards, versioned
  - `merchants.json`: Placeholder (Day 2)

- **Test Suite**
  - `tests/cards.test.js`: 8 validation tests
  - Test coverage: card data integrity, required fields, reasonable rates

### Technical
- **Storage:**
  - `chrome.storage.sync`: User's selected cards
  - `chrome.storage.local`: Cached card/merchant data
- **Permissions:** storage, activeTab
- **Host Permissions:** rewardly.ca (for API sync)

---

## Upcoming (Days 4-5)

### Day 4 (Planned)
- Savings tracker (log recommendations, show monthly total)
- Affiliate recommendation engine (suggest missing high-value cards)
- Affiliate landing pages (on rewardly.ca)
- Analytics events (privacy-friendly logging)

### Day 5 (Planned)
- Canadian loyalty programs (PC Optimum, Scene+, Triangle)
- Onboarding flow (3-step wizard)
- Chrome Web Store submission
- Landing page update (rewardly.ca)

---

## Version History

| Version | Date       | Milestone | Tests | LOC   |
|---------|------------|-----------|-------|-------|
| 0.3.0   | 2026-03-21 | Day 3     | 94    | 1,677 |
| 0.2.0   | 2026-03-20 | Day 2     | 37    | ~800  |
| 0.1.0   | 2026-03-19 | Day 1     | 8     | ~400  |

---

## Notes

- All changes follow the 5-day sprint plan (see `PLAN.md`)
- Test coverage: 94 passing, 0 failures
- No breaking changes between days
- All Day 1-2 functionality remains intact in Day 3

---

**Maintainer:** Rewardly Team  
**License:** TBD  
**Repository:** [github.com/yourusername/rewardly](https://github.com/yourusername/rewardly) *(placeholder)*
