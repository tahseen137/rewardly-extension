# Rewardly Browser Extension — 5-Day Sprint
**Start:** Mar 21 (Sat) | **Ship:** Mar 26 (Thu)
**Model:** Codex 5.4 for all dev | **Integration tests after each day**

---

## Day 1 (Sat Mar 22): Foundation + Card Data API
**Goal:** Extension skeleton + complete Canadian card database

### Tasks:
1. Chrome Manifest V3 extension scaffold (popup, content script, background service worker)
2. Card database JSON — all major Canadian credit cards with:
   - Card name, issuer, annual fee
   - Category earn rates (groceries, gas, dining, drugstore, travel, general)
   - Point valuations (cents per point)
   - Effective cashback % per category
3. Card wallet UI — user picks "I have these cards" from searchable list
4. Chrome storage sync — persist selected cards across sessions
5. Basic popup showing user's cards and their best categories

### Tests:
- Unit: card data validation (all rates present, no nulls)
- Integration: install extension → select cards → close/reopen → cards persisted
- Manual: verify popup renders correctly

6. Backend API endpoint on rewardly.ca: `/api/cards.json`, `/api/merchants.json`
   - Extension fetches data from API (not hardcoded)
   - Version number for cache invalidation
   - Extension caches locally, checks for updates every 24h
7. Data sourcing: scrape top 6 Canadian bank card pages for current rates
   - RBC, TD, CIBC, Scotiabank, BMO, Amex Canada
   - Verify all earn rates, annual fees, sign-up bonuses are March 2026 accurate

### Tests:
- Unit: card data validation (all rates present, no nulls)
- Unit: API endpoint returns valid JSON with version
- Integration: install extension → select cards → close/reopen → cards persisted
- Integration: extension fetches from API, caches locally, works offline from cache
- Manual: verify popup renders correctly

### Deliverable: Extension installs, user can select their cards, popup shows card list. Data served from API.

---

## Day 2 (Sun Mar 23): Merchant Detection + Best Card Logic
**Goal:** Extension detects where you're shopping and shows the best card

### Tasks:
1. Merchant-to-category mapping (top 200 Canadian merchants):
   - Groceries: Loblaws, Metro, Sobeys, FreshCo, No Frills, Walmart Grocery, etc.
   - Gas: Petro-Canada, Esso, Shell, Canadian Tire Gas, Costco Gas
   - Dining: Uber Eats, DoorDash, SkipTheDishes, Tim Hortons, McDonald's, etc.
   - Drugstore: Shoppers Drug Mart, Rexall, London Drugs
   - Travel: Air Canada, WestJet, Expedia.ca, Hotels.com
   - General: Amazon.ca, Costco, Canadian Tire, Best Buy, etc.
2. Content script: detect current merchant from URL/domain
3. Best card algorithm: given user's cards + merchant category → rank by effective cashback
4. Floating popup/badge on merchant pages showing: "Use [Card Name] → X% back"
5. Handle edge cases: unknown merchants default to "general spend" category

### Tests:
- Unit: algorithm returns correct best card for each category
- Unit: merchant mapping covers top 200 domains
- Integration: visit amazon.ca → correct card suggested; visit loblaws.ca → grocery card suggested
- Regression: Day 1 card selection still works

### Deliverable: Visit any major Canadian merchant → see best card recommendation.

---

## Day 3 (Mon Mar 24): Checkout Detection + Smart Popup UX
**Goal:** Popup appears at the right moment with polished UX

### Tasks:
1. Checkout page detection (URL patterns: /checkout, /cart, /payment, /pay)
2. Smart popup positioning — non-intrusive banner or floating card near payment forms
3. Popup shows:
   - Best card name + issuer logo
   - Earn rate: "5x points = 10.5¢/$"
   - Effective cashback: "$4.20 back on this $40 purchase" (if cart total detectable)
   - "Wrong card?" link to see ranking of all user's cards for this merchant
4. Dismiss/snooze behavior — don't annoy users
5. Settings page: enable/disable popup, whitelist/blacklist merchants
6. Extension icon badge: shows best card abbreviation (e.g., "AC" for Amex Cobalt)

### Tests:
- Unit: checkout URL detection regex covers major patterns
- Integration: full flow — select cards → visit Loblaws → go to checkout → popup appears with correct card
- Regression: Day 1 + Day 2 features still work
- UX: popup doesn't break any merchant checkout pages (test top 10 sites)

### Deliverable: Polished checkout popup showing best card with earn rate math.

---

## Day 4 (Tue Mar 25): Savings Tracker + Affiliate Engine
**Goal:** Track savings + revenue model via card recommendations

### Tasks:
1. Savings tracker:
   - Log each "recommendation shown" event with merchant, category, card, estimated savings
   - Running total in popup: "Rewardly saved you $X this month"
   - Simple stats: # of recommendations, top categories, most-used card
2. Affiliate recommendation engine:
   - Detect when user is missing a high-value card for their spending pattern
   - "You'd earn 3x more on groceries with Amex Cobalt. Learn more →"
   - Link to rewardly.ca/cards/[card-slug] (affiliate landing pages)
   - Frequency cap: max 1 recommendation per week per card
3. Affiliate landing page template on rewardly.ca:
   - Card details + why it's recommended
   - "Apply Now" button with affiliate tracking link
   - Placeholder affiliate links (swap in real ones when approved by issuers)
4. Analytics events: extension_installed, card_added, recommendation_shown, affiliate_clicked

### Tests:
- Unit: savings calculation accuracy
- Unit: affiliate frequency cap works
- Integration: use extension for 5 mock purchases → savings total correct → affiliate shows once
- Regression: full Day 1-3 flow still works

### Deliverable: Savings dashboard + affiliate "upgrade your card" recommendations.

---

## Day 5 (Wed Mar 26): Canadian Loyalty Programs + Polish + Chrome Web Store
**Goal:** Ship it.

### Tasks:
1. Canadian loyalty program intelligence:
   - PC Optimum: earn rates at Loblaws/Shoppers, point value (0.1¢/pt base, 0.15¢ optimized)
   - Scene+: earn rates at Sobeys/Cineplex, point value
   - Triangle Rewards: Canadian Tire/Sport Chek, point value
   - Show loyalty earnings alongside credit card earnings: "PC Optimum 15x + Amex Cobalt 5x = 12.5% total back"
2. Onboarding flow:
   - First install: "Welcome to Rewardly" → pick your cards (3 steps max)
   - Optional: pick your loyalty programs
3. Chrome Web Store listing:
   - Screenshots (5), description, promotional images
   - Privacy policy page on rewardly.ca
   - Submit for review
4. Landing page update on rewardly.ca:
   - Hero: "Know your best card at every checkout" + Install button
   - How it works section
   - Savings calculator preview
5. Final integration test suite:
   - Fresh install → onboarding → add cards → visit 10 merchants → checkout popup → savings tracked → affiliate shown → all passing

### Tests:
- Unit: loyalty program calculations correct
- Integration: FULL end-to-end test (install → onboard → shop → save → recommend)
- Regression: everything from Day 1-4
- Cross-browser: Chrome + Edge (both Chromium, same extension)

### Deliverable: Published on Chrome Web Store. rewardly.ca updated. Ready for users.

---

## Architecture

```
rewardly-extension/
├── manifest.json          (Manifest V3)
├── background/
│   └── service-worker.js  (event handling, analytics)
├── content/
│   └── content-script.js  (merchant detection, popup injection)
├── popup/
│   ├── popup.html         (main extension popup)
│   ├── popup.js
│   └── popup.css
├── onboarding/
│   ├── onboarding.html
│   └── onboarding.js
├── data/
│   ├── cards.json         (Canadian credit card database)
│   ├── merchants.json     (domain → category mapping)
│   └── loyalty.json       (Canadian loyalty programs)
├── lib/
│   ├── best-card.js       (ranking algorithm)
│   ├── savings.js         (savings tracker)
│   └── affiliate.js       (recommendation engine)
├── assets/
│   └── icons/             (16, 48, 128px)
└── tests/
    ├── cards.test.js
    ├── best-card.test.js
    ├── merchants.test.js
    ├── savings.test.js
    └── integration.test.js
```

## Daily Schedule
Each day's agent spawns at **8am ET**, works independently. Reports completion to Telegram.
Evening: Aragorn reviews + I run integration tests.

## Success Criteria
- Extension installs cleanly on Chrome
- Best card popup works on top 50 Canadian merchant sites
- Savings tracker accumulates correctly
- At least 1 affiliate recommendation triggers per shopping session
- No console errors, no broken checkout pages
- Published on Chrome Web Store by end of Day 5
