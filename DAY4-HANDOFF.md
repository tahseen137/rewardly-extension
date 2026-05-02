# Day 4 Handoff — Savings Tracker + Affiliate Engine

**From:** Day 3 Builder (Subagent)  
**To:** Day 4 Builder  
**Status:** Day 3 complete, ready for Day 4

---

## What's Done (Days 1-3)

✅ Extension scaffold (Manifest V3)  
✅ 47 Canadian cards with earn rates  
✅ 240 merchant mappings  
✅ Best card ranking algorithm  
✅ Card wallet UI  
✅ Floating popup on merchant pages  
✅ Checkout detection (URL + DOM)  
✅ Dual-mode popup (normal vs checkout)  
✅ Settings page (enable/disable, blacklist)  
✅ Extension badge (card abbreviation + color)  
✅ Dark mode support  
✅ 94 tests passing  

**Codebase:** 1,677 lines of logic + 1,551 lines of tests

---

## Your Day 4 Scope (from PLAN.md)

### 1. Savings Tracker

**Goal:** Track and display cumulative savings from using recommended cards.

**What to build:**
- **Event logging:** Log every time a recommendation is shown
  - Store: `{ timestamp, merchant, category, cardUsed, estimatedSavings }`
  - Use `chrome.storage.local` (unlimited size for local data)
  
- **Running total:** 
  - Calculate: `SUM(estimatedSavings)` for current month
  - Display in popup: "Rewardly saved you $X this month"
  
- **Stats view:**
  - Number of recommendations shown
  - Top 3 categories (by recommendation count)
  - Most-used card (by recommendation count)
  - Total estimated savings (all-time)
  
- **UI locations:**
  - Popup header: "Saved $X this month" (small badge)
  - Extension popup (click icon): Full stats dashboard
  - Settings page: Link to "View Savings" or inline stats

**Data structure suggestion:**
```json
{
  "rewardly_savings_log": [
    {
      "id": "uuid-v4",
      "timestamp": 1710993600000,
      "merchant": "loblaws.ca",
      "merchantName": "Loblaws",
      "category": "groceries",
      "cardId": "amex-cobalt",
      "cardName": "Amex Cobalt",
      "effectiveCashback": 0.105,
      "cartTotal": 42.99,
      "estimatedSavings": 4.51,
      "isCheckout": true
    }
  ],
  "rewardly_stats": {
    "totalSavings": 127.45,
    "monthToDateSavings": 23.50,
    "recommendationCount": 54,
    "lastUpdated": 1710993600000
  }
}
```

**Integration points:**
- `content-script.js` → Call `logRecommendation()` after `createRecommendationPopup()`
- `popup.js` → Display stats in existing popup UI
- `lib/savings.js` → New file with logging + stats functions

---

### 2. Affiliate Recommendation Engine

**Goal:** Suggest missing high-value cards based on user's spending patterns.

**Detection logic:**
1. **Analyze user's recommendation history** (from savings log)
   - Top 3 categories by frequency (e.g., groceries: 40%, dining: 30%, gas: 20%)
   
2. **Compare current cards vs available cards:**
   - For each top category, find best available card
   - If user doesn't have it → candidate for recommendation
   
3. **Calculate "savings gap":**
   - Current best card: 5% cashback
   - Best available card: 10% cashback
   - Gap: 5% → "You'd earn 2x more with Amex Cobalt"

**Recommendation rules:**
- **Frequency cap:** Max 1 recommendation per week per card
- **Threshold:** Only recommend if gap is ≥2% cashback
- **Dismiss:** User can dismiss → don't show again for 30 days
- **Context:** Show in popup footer (small banner) OR as standalone popup

**UI/UX:**
```
┌─────────────────────────────────────┐
│ 💡 Earn 2x more on groceries        │
│                                     │
│ You shop at Loblaws often.          │
│ Amex Cobalt earns 10.5% vs your    │
│ current 5%.                         │
│                                     │
│ [Learn More] [Dismiss]              │
└─────────────────────────────────────┘
```

**Integration points:**
- `lib/affiliate.js` → New file with recommendation logic
- `content-script.js` → Check `shouldShowAffiliateRecommendation()` after main popup
- Persist dismissals: `chrome.storage.sync['rewardly_affiliate_dismissed']`

---

### 3. Affiliate Landing Pages (on rewardly.ca)

**Goal:** Create card detail pages with affiliate links.

**What to build:**
- `/cards/[card-slug]` page (e.g., `/cards/amex-cobalt`)
- **Content:**
  - Card image (placeholder)
  - Annual fee, earn rates, point value
  - "Why we recommend this card" (category-specific)
  - "Apply Now" button with affiliate link
  - Comparison table (this card vs alternatives)
  
- **Tracking:**
  - URL param: `?ref=extension&category=groceries&user_id=[uuid]`
  - Log clicks in backend (optional for now)

**Placeholder affiliate links:**
- Use `https://rewardly.ca/apply/[card-id]?ref=extension` for now
- Replace with real affiliate links when approved by issuers

**Integration:**
- Extension popup → "Learn More" button → Opens `chrome.tabs.create({ url })`
- Track click: `chrome.runtime.sendMessage({ action: 'affiliateClick', cardId })`

---

### 4. Analytics Events

**Goal:** Track key extension usage metrics (privacy-friendly).

**Events to log:**
```javascript
// Installation
{ event: 'extension_installed', timestamp, version }

// Card management
{ event: 'card_added', timestamp, cardId }
{ event: 'card_removed', timestamp, cardId }

// Recommendations
{ event: 'recommendation_shown', timestamp, merchant, category, cardId, isCheckout }

// Affiliate
{ event: 'affiliate_shown', timestamp, cardId, category }
{ event: 'affiliate_clicked', timestamp, cardId, category }
{ event: 'affiliate_dismissed', timestamp, cardId }

// Settings
{ event: 'settings_changed', timestamp, setting, newValue }
{ event: 'site_blacklisted', timestamp, domain }
```

**Storage:**
- `chrome.storage.local['rewardly_analytics']` (array of events)
- Max 1000 events (prune oldest when limit reached)
- **No PII:** Don't log user_id, IP, or personal data
- **Local-only** for now (no external analytics service)

**Optional (future):** Export to CSV or send to backend (with user consent)

---

## Files You'll Create (Day 4)

1. **`lib/savings.js`** (~200 lines)
   - `logRecommendation(merchant, card, savings)`
   - `getMonthToDateSavings()`
   - `getTotalSavings()`
   - `getTopCategories()`
   - `getMostUsedCard()`

2. **`lib/affiliate.js`** (~150 lines)
   - `analyzeSpendingPatterns()`
   - `findMissingHighValueCards()`
   - `shouldShowAffiliateRecommendation(cardId)`
   - `dismissAffiliateRecommendation(cardId, durationDays)`

3. **`lib/analytics.js`** (~100 lines)
   - `logEvent(eventName, metadata)`
   - `getEvents(filterOptions)`
   - `pruneOldEvents(maxCount)`

4. **`tests/savings.test.js`** (~200 lines)
   - Test savings calculation
   - Test monthly aggregation
   - Test stats generation

5. **`tests/affiliate.test.js`** (~150 lines)
   - Test spending pattern analysis
   - Test recommendation logic
   - Test frequency cap

6. **`tests/analytics.test.js`** (~100 lines)
   - Test event logging
   - Test pruning
   - Test filtering

---

## Files You'll Modify (Day 4)

1. **`content/content-script.js`**
   - Import `savings.js`, `affiliate.js`, `analytics.js`
   - After `createRecommendationPopup()`, call `logRecommendation()`
   - After main popup, check `shouldShowAffiliateRecommendation()`
   - Log analytics events: `recommendation_shown`, `affiliate_shown`

2. **`popup/popup.js`**
   - Add stats section to popup UI
   - Show: "Saved $X this month" badge
   - Optional: Full stats dashboard (or link to settings)

3. **`background/service-worker.js`**
   - Listen for `affiliateClick` message
   - Log analytics event
   - Open affiliate landing page

4. **`options/options.html` + `options.js`**
   - Add "View Savings" section
   - Display: total savings, top categories, most-used card
   - Optional: Export as CSV button

---

## Existing Code You Can Reuse

### 1. Checkout Context (from Day 3)
```javascript
// Already in content-script.js
checkoutContext = getCheckoutContext();
// Returns: { isCheckout: boolean, cartTotal: number|null }
```

Use `checkoutContext.cartTotal` for savings calculation.

### 2. Ranked Cards (from Day 2)
```javascript
// Already in content-script.js
const rankedCards = rankCards(userCards, merchant.category);
const bestCard = rankedCards[0];
```

Use `rankedCards` to compare user's best card vs all available cards.

### 3. Merchant Detection (from Day 2)
```javascript
// Already in content-script.js
currentMerchant = detectMerchant();
// Returns: { domain, name, category, subcategory }
```

Use `currentMerchant.category` for spending pattern analysis.

### 4. Card Database (from Day 1)
```javascript
// Already loaded in content-script.js
cardsData = { version, lastUpdated, cards: [...] }
```

Use `cardsData.cards` to find all available cards for a category.

---

## Testing Strategy

### Unit Tests
- Test savings calculation accuracy
- Test monthly aggregation (crossing month boundaries)
- Test spending pattern analysis
- Test affiliate recommendation logic
- Test frequency cap enforcement

### Integration Tests
- Full flow: show recommendation → log savings → display stats
- Affiliate flow: analyze patterns → show recommendation → dismiss → respect cap
- Analytics flow: trigger events → verify logged → verify pruning

### Regression Tests
- Run ALL Day 1-3 tests (should still pass)
- Verify Day 4 changes don't break existing features

**Goal:** 120+ tests passing (94 existing + ~30 new)

---

## Edge Cases to Handle

1. **First-time user (no history):**
   - Don't show affiliate recommendations yet
   - Wait for at least 5 recommendations before analyzing

2. **User already has all best cards:**
   - Don't show affiliate recommendations
   - Maybe show "You're using the best cards! 🎉"

3. **Savings log grows too large:**
   - Prune events older than 90 days
   - Keep monthly aggregates for history

4. **User dismisses all affiliate recommendations:**
   - Respect dismissals
   - Re-show after dismissal expires (30 days)

5. **Cart total unknown (Day 3 limitation):**
   - Estimate savings based on average transaction size
   - OR skip savings estimate (show "Unknown")

---

## Success Criteria (Day 4)

✅ Savings tracker logs every recommendation  
✅ Monthly savings total displays correctly  
✅ Stats show top categories + most-used card  
✅ Affiliate recommendations appear when appropriate  
✅ Frequency cap enforced (max 1 per week per card)  
✅ Affiliate landing pages functional (on rewardly.ca)  
✅ Analytics events logged (privacy-friendly)  
✅ All Day 1-3 tests still pass  
✅ New Day 4 tests pass (~30 tests)  

---

## Handoff Checklist

Before starting Day 4:

1. ✅ Read `PLAN.md` (Day 4 section)
2. ✅ Read this `DAY4-HANDOFF.md`
3. ✅ Run all Day 1-3 tests (should be 94 passing)
4. ✅ Review `content-script.js` (understand popup flow)
5. ✅ Review `lib/best-card.js` (understand ranking)
6. ✅ Review `data/cards.json` (understand card structure)

After completing Day 4:

1. ⏳ Run all tests (Day 1-4) → should be 120+ passing
2. ⏳ Write `DAY4-COMPLETION.md` (like `DAY3-COMPLETION.md`)
3. ⏳ Send completion report to Telegram
4. ⏳ Create `DAY5-HANDOFF.md` for next builder

---

## Questions?

If you're stuck:
1. Check existing code patterns (Day 1-3)
2. Read test files (they show expected behavior)
3. Check `PLAN.md` for original requirements

If something is unclear:
- Document it in your completion report
- Propose a solution and get approval

---

**Good luck with Day 4! 🚀**

The foundation is solid — you're building on 94 passing tests and 1,677 lines of clean code.
