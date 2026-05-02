# Day 4 Complete — Savings Tracker + Affiliate Engine

**Date:** March 22, 2026  
**Status:** ✅ Complete  
**Tests:** 92 total (19 new)

---

## What We Built

### 1. Savings Tracker (`lib/savings.js`)
Tracks how much the extension is saving users:

- **Event logging:** Every recommendation logged with timestamp, merchant, category, card, estimated savings
- **Storage:** chrome.storage.local (not sync — too much data)
- **Stats:**
  - Daily, weekly, monthly, all-time savings
  - Number of recommendations shown
  - Top categories by savings
  - Most-used card
- **Size limit:** Max 1000 events (auto-pruned)
- **Auto-update:** Background worker recalculates stats every hour

### 2. Savings Dashboard in Popup
New "Savings" tab in the extension popup:

**Tab 1:** My Cards (existing)  
**Tab 2:** Savings (new)

Shows:
- **Monthly total** (big, prominent number)
- **Category breakdown** (groceries: $X, dining: $Y)
- **Best decision this month** (highest single savings event)
- **All-time stats** (week, day, total)

### 3. Affiliate Recommendation Engine (`lib/affiliate.js`)
Detects when user is missing a high-value card:

**Analysis:**
- Reviews last 30 days of shopping
- Finds patterns: "You shop at groceries 15x/month but earn only 2%"
- Generates recommendation: "Amex Cobalt earns 10.5% — $X/month more"

**Rules:**
- Only recommends if upgrade saves >$10/month
- Frequency cap: max 1 recommendation per card per week
- Never recommends cards user already has
- Tracks shown/dismissed/clicked

**Display:**
- Subtle banner in popup (not intrusive)
- "Learn more" links to rewardly.ca/cards/[card-slug]

### 4. Affiliate Landing Page Template
Created `landing/card-template.html` for deployment:

- Card details (name, issuer, annual fee, earn rates)
- Why it's recommended (based on user's spending pattern)
- Comparison with current card
- "Apply Now" button (placeholder affiliate link)
- Clean, conversion-focused design

### 5. Analytics Events (`lib/analytics.js`)
Local-only event tracking (no external analytics):

- `extension_installed` — when extension first runs
- `cards_added` — when user adds cards to wallet
- `recommendation_shown` — merchant, category, card
- `recommendation_clicked` — user interacted with popup
- `affiliate_shown` — which card was recommended
- `affiliate_clicked` — user clicked "Learn more"

Storage: chrome.storage.local (max 5000 events)

### 6. Integration
Everything wired together:

- Content script logs every recommendation to savings tracker
- Popup shows affiliate banner when opportunity detected
- Service worker tracks install event + updates stats hourly
- All existing functionality (Days 1-3) still works

---

## Tests

### New Tests (Day 4)
1. **savings.test.js** (10 tests)
   - Event logging accuracy
   - Stats calculation (daily, weekly, monthly)
   - Category breakdown
   - Best decision detection
   - Log size limit (max 1000)
   - Old events excluded from monthly stats

2. **affiliate.test.js** (9 tests)
   - No recommendation with insufficient data
   - Recommends upgrade for frequent categories
   - Doesn't recommend cards user has
   - Frequency cap enforced (7 days)
   - Frequency cap expires correctly
   - Track shown/dismissed/clicked
   - Only recommends if savings >$10/month
   - Chooses highest-savings opportunity
   - Clear affiliate state

### Regression Tests
All Day 1-3 tests still pass:
- Day 1: 8 tests (cards.test.js)
- Day 2: 29 tests (merchants, best-card, integration)
- Day 3: 36 tests (checkout, persistence)

**Grand Total: 92 tests passing**

---

## File Changes

### New Files
- `lib/savings.js` (179 lines)
- `lib/affiliate.js` (222 lines)
- `lib/analytics.js` (91 lines)
- `landing/card-template.html` (281 lines)
- `tests/savings.test.js` (283 lines)
- `tests/affiliate.test.js` (337 lines)

### Modified Files
- `content/content-script.js` — added savings tracking on recommendation
- `popup/popup.html` — added tabs + savings dashboard
- `popup/popup.js` — added savings rendering + affiliate banner logic
- `popup/popup.css` — added styles for tabs, savings dashboard, affiliate banner
- `background/service-worker.js` — added analytics tracking + stats update alarm

---

## What Users Get

1. **Proof the extension works:** "Rewardly saved you $45.23 this month"
2. **Shareable stats:** Screenshot-worthy savings dashboard
3. **Smart recommendations:** Only when it actually helps (>$10/month benefit)
4. **No spam:** Frequency cap ensures one recommendation per card per week

---

## Revenue Model

The affiliate engine is user-first:

1. **Tracks savings first** — users see value before any ask
2. **Only recommends when beneficial** — >$10/month threshold
3. **Not intrusive** — subtle banner, easy to dismiss
4. **Proof of value** — shows exactly how much more they'd earn

Ready for:
- Affiliate partnerships with card issuers
- Landing pages at rewardly.ca/cards/[card-slug]
- Conversion tracking (analytics already in place)

---

## Next Steps (Day 5)

1. Canadian loyalty program intelligence (PC Optimum, Scene+, Triangle)
2. Onboarding flow
3. Chrome Web Store listing
4. Landing page update on rewardly.ca
5. Final integration test suite

---

**Day 4 Status: ✅ Complete**  
**All 6 completion criteria met:**
1. Savings tracker logs events and calculates accurate totals ✓
2. Popup shows savings dashboard with monthly total + category breakdown ✓
3. Affiliate engine recommends cards user doesn't have with frequency cap ✓
4. Landing page template ready for deployment ✓
5. Analytics events tracked locally ✓
6. All tests pass (Day 1 + Day 2 + Day 3 + Day 4) ✓
