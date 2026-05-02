# Rewardly — Browser Extension

**Your best credit card at every Canadian checkout**

Chrome extension that shows which credit card earns the most rewards at 240+ Canadian merchants. Combines credit card earnings with loyalty programs (PC Optimum, Scene+, Triangle, Aeroplan, Air Miles).

---

## Quick Start (Development)

```bash
# 1. Load extension in Chrome
chrome://extensions → Enable Developer Mode → Load unpacked → select this folder

# 2. Run tests
node tests/cards.test.js
node tests/merchants.test.js
node tests/best-card.test.js
node tests/checkout.test.js
node tests/savings.test.js
node tests/affiliate.test.js
node tests/loyalty.test.js
node tests/integration-final.test.js

# All tests should pass (292/292)
```

---

## Features

### ✅ Day 1: Foundation + Card Data
- Extension scaffold (Manifest V3)
- 47 Canadian credit cards with earn rates
- Card wallet UI (user selects their cards)
- Chrome storage sync

### ✅ Day 2: Merchant Detection + Best Card Logic
- 240 Canadian merchants (domain → category mapping)
- Best card ranking algorithm
- Floating popup on merchant pages showing best card
- Badge on extension icon

### ✅ Day 3: Checkout Detection + Smart Popup UX
- Checkout page detection
- Enhanced popup at payment pages
- Dismiss/snooze/blacklist merchants
- Settings page

### ✅ Day 4: Savings Tracker + Affiliate Engine
- Track savings over time (daily/weekly/monthly/all-time)
- Category breakdown
- Affiliate recommendations (upgrade card suggestions)
- Frequency caps (max 1/week per card)

### ✅ Day 5: Loyalty Programs + Onboarding + Chrome Web Store Prep
- 5 Canadian loyalty programs (PC Optimum, Scene+, Triangle, Aeroplan, Air Miles)
- Combined earnings display (credit card + loyalty)
- 3-step onboarding flow
- Chrome Web Store listing assets
- Landing page
- Privacy policy
- Full regression testing (292 tests)

---

## File Structure

```
rewardly-extension/
├── manifest.json                    Extension config (v1.0.0)
├── background/
│   └── service-worker.js           Event handling, data sync, analytics
├── content/
│   └── content-script.js           Merchant detection, popup injection
├── popup/
│   ├── popup.html                  Main extension popup
│   ├── popup.js                    Card selection, savings dashboard
│   └── popup.css                   Popup styling
├── onboarding/
│   ├── onboarding.html             3-step onboarding wizard
│   ├── onboarding.js               Card & loyalty program selection
│   └── onboarding.css              Onboarding styling
├── options/
│   └── options.html                Settings page
├── data/
│   ├── cards.json                  47 Canadian credit cards
│   ├── merchants.json              240 Canadian merchants
│   └── loyalty.json                5 Canadian loyalty programs
├── lib/
│   ├── best-card.js                Ranking algorithm
│   ├── savings.js                  Savings tracker
│   ├── affiliate.js                Recommendation engine
│   └── loyalty.js                  Combined earnings calculation
├── assets/
│   └── icons/                      Extension icons (16, 48, 128px)
├── store/
│   ├── description.txt             Chrome Web Store description
│   ├── short-description.txt       132-char summary
│   └── SUBMISSION-GUIDE.md         Submission instructions
├── landing/
│   └── index.html                  Landing page (for rewardly.ca)
├── privacy-policy.html             Privacy policy (for rewardly.ca)
└── tests/
    ├── cards.test.js               Card data validation (8 tests)
    ├── merchants.test.js           Merchant data validation (13 tests)
    ├── best-card.test.js           Algorithm tests (16 tests)
    ├── checkout.test.js            Checkout detection (36 tests)
    ├── savings.test.js             Savings tracker (10 tests)
    ├── affiliate.test.js           Affiliate engine (9 tests)
    ├── loyalty.test.js             Loyalty programs (108 tests)
    ├── integration-day2.test.js    Day 2 integration (13 tests)
    ├── integration-day3.test.js    Day 3 integration (6 tests)
    ├── integration-final.test.js   Final integration (68 tests)
    └── persistence.test.js         Storage persistence (5 tests)
```

---

## Tech Stack

- **Manifest:** V3 (latest Chrome extension standard)
- **Storage:** chrome.storage.sync (cards, loyalty) + chrome.storage.local (savings log)
- **Background:** Service Worker (no persistent background page)
- **Content Script:** Injected on all URLs (merchant detection)
- **Popup:** HTML + vanilla JS (no frameworks)
- **Testing:** Node.js test runner (no dependencies)

---

## Data Sources

### Credit Cards (`data/cards.json`)
- 47 cards from major Canadian issuers (Amex, RBC, TD, CIBC, Scotiabank, BMO, Tangerine, Rogers)
- Earn rates per category (groceries, gas, dining, drugstore, travel, general)
- Point valuations (cents per point)
- Effective cashback calculations

### Merchants (`data/merchants.json`)
- 240 Canadian merchant domains
- Category mappings (groceries, gas, dining, drugstore, travel, general)
- Subcategory tags where applicable

### Loyalty Programs (`data/loyalty.json`)
- PC Optimum (Loblaws banners, Shoppers, Esso)
- Scene+ (Sobeys, Cineplex, Shell)
- Triangle Rewards (Canadian Tire, Sport Chek, Mark's)
- Aeroplan (Air Canada, Star Alliance)
- Air Miles (Shell, Sobeys, Staples, RONA)

---

## Architecture

### 1. Merchant Detection (content-script.js)
```javascript
// Extract root domain from URL
extractRootDomain('shop.loblaws.ca') → 'loblaws.ca'

// Match against merchants.json
merchantsData.merchants['loblaws.ca'] → { category: 'groceries', ... }
```

### 2. Best Card Ranking (lib/best-card.js)
```javascript
rankCards(userCards, 'groceries') → [
  { name: 'Amex Cobalt', effectiveCashback: 0.105 },  // 10.5%
  { name: 'Tangerine', effectiveCashback: 0.02 },     // 2%
  ...
]
```

### 3. Combined Earnings (lib/loyalty.js)
```javascript
calculateCombinedEarnings(card, loyaltyProgram, 'loblaws.ca', 100) →
{
  cardEarnings: 10.50,      // Amex Cobalt 10.5%
  loyaltyEarnings: 2.25,    // PC Optimum 15x optimized
  combinedEarnings: 12.75,  // Total
  combinedRate: 0.1275      // 12.75%
}
```

### 4. Popup Injection (content-script.js)
```javascript
// Create floating popup with best card recommendation
createRecommendationPopup(merchant, bestCard, allRanked, checkoutCtx)

// Popup shows:
// "Best card: Amex Cobalt (10.5% back)"
// "PC Optimum 15x + Amex Cobalt 5x = 12.5% total back"
```

---

## Privacy & Security

**What we collect:**
- Card names you select (e.g., "Amex Cobalt")
- Loyalty program IDs (e.g., "pc-optimum")
- Merchant visit logs (e.g., "Loblaws, groceries, $10.50 saved")

**What we DON'T collect:**
- ❌ Credit card numbers or CVVs
- ❌ Bank credentials
- ❌ Purchase amounts
- ❌ Personal identifying information
- ❌ Browsing history outside merchant detection

**Storage:**
- All data stored locally on your device (chrome.storage)
- No external servers or databases
- No data sold or shared with third parties

See `privacy-policy.html` for full details.

---

## Testing

```bash
# Run all tests
for test in tests/*.test.js; do node "$test"; done

# Run specific test suite
node tests/loyalty.test.js

# Expected output: 292/292 tests passing
```

**Test Coverage:**
- Data validation (cards, merchants, loyalty programs)
- Algorithm correctness (ranking, earnings calculations)
- Checkout detection (URL patterns, cart extraction)
- Savings tracker (logging, stats aggregation)
- Affiliate engine (spending analysis, frequency caps)
- Loyalty integration (combined earnings)
- File structure integrity
- End-to-end user flows

---

## Chrome Web Store Submission

See `store/SUBMISSION-GUIDE.md` for step-by-step instructions.

**Quick checklist:**
- [ ] Chrome Developer account created ($5 fee)
- [ ] Privacy policy uploaded to rewardly.ca
- [ ] 5 screenshots taken (1280x800px)
- [ ] Promotional tile created (440x280px)
- [ ] Extension tested in clean Chrome profile
- [ ] All tests passing
- [ ] No console errors on major sites

---

## Development Notes

### Adding a New Card
1. Add to `data/cards.json`:
```json
{
  "id": "unique-id",
  "name": "Card Name",
  "issuer": "Bank Name",
  "network": "Visa/Mastercard/Amex",
  "annualFee": 120,
  "categories": {
    "groceries": {
      "multiplier": 5,
      "pointValue": 0.021,
      "effectiveCashback": 0.105
    },
    ...
  }
}
```
2. Run `node tests/cards.test.js` to validate

### Adding a New Merchant
1. Add to `data/merchants.json`:
```json
{
  "merchantdomain.ca": {
    "name": "Merchant Name",
    "category": "groceries",
    "subcategory": null
  }
}
```
2. Run `node tests/merchants.test.js` to validate

### Adding a Loyalty Program Merchant
1. Add merchant to loyalty program in `data/loyalty.json`:
```json
{
  "programs": {
    "pc-optimum": {
      "merchants": {
        "newmerchant.ca": {
          "baseRate": 10,
          "promoRate": 15,
          "description": "10 pts/$1 base"
        }
      }
    }
  }
}
```
2. Run `node tests/loyalty.test.js` to validate

---

## Roadmap (Post-Launch)

### v1.1 (Q2 2026)
- [ ] Real-time earn rate updates via API
- [ ] Chrome Web Store reviews integration
- [ ] Export savings data (CSV)
- [ ] Dark mode theme

### v1.2 (Q3 2026)
- [ ] Firefox extension port
- [ ] Safari extension (Manifest V3 conversion)
- [ ] Real affiliate partnerships (RBC, Amex, TD)

### v2.0 (Q4 2026)
- [ ] AI-powered spend analysis
- [ ] Card application recommendations
- [ ] Annual fee ROI calculator
- [ ] Community card reviews

---

## License

**Proprietary** — Copyright 2026 Motu Inc. (Rewardly)

This extension is currently closed-source. Contributions not accepted at this time.

---

## Support

- **Website:** https://rewardly.ca
- **Email:** support@rewardly.ca
- **Issues:** (After Chrome Web Store launch, use store reviews)

---

**Built with ❤️ in Canada**  
Agent: Codex 5.4 | March 2026
