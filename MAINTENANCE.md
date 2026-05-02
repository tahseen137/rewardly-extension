# Rewardly Extension — Maintenance Guide

## Quick Reference

### Data Flow
```
Supabase (https://zdlozhpmqrtvvhdzbmrv.supabase.co)
  ↓ (fetched by)
service-worker.js (background/service-worker.js)
  ↓ (stores in)
chrome.storage.local['rewardly_cards_cache']
  ↓ (read by)
┌─────────────┬──────────┬──────────────┬──────────┐
│ onboarding  │  popup   │ content      │ options  │
└─────────────┴──────────┴──────────────┴──────────┘
```

### How Cards Are Loaded

**Priority:**
1. **chrome.storage.local** (cached from Supabase, refreshed every 24h)
2. **fetchCardsFromSupabase()** (direct fetch if cache empty)
3. **data/cards.json** (bundled fallback, 47 cards — last resort)

**Files that load cards:**
- `background/service-worker.js` — Syncs from Supabase every 24h
- `onboarding/onboarding.js` — Loads for card picker
- `popup/popup.js` — Loads for card picker
- `content/content-script.js` — Loads for recommendations
- `options/options.js` — Loads for settings

---

## Common Tasks

### Add a New Card to Database

1. Add card to Supabase `cards` table
2. Add category rewards to `category_rewards` table
3. Wait up to 24 hours OR force sync:
   ```javascript
   // In service worker console:
   syncDataFromAPI();
   ```
4. Verify: `chrome.storage.local.get('rewardly_cards_cache')`

### Change Calculation Logic

**⚠️ CRITICAL:** Must match rewardly.ca exactly

**Files to modify:**
- `lib/supabase.js` — Core calculation functions:
  - `pointsToCad(points, card)`
  - `getApplicableMultiplier(card, category)`
  - `calculateEffectiveCashback(card, category)`

**Testing:**
```bash
cd rewardly-extension
node tests/verify-supabase-integration.js
node tests/final-audit.js
```

### Update Supabase Credentials

**Files to modify:**
- `lib/supabase.js` — Update `SUPABASE_URL` and `SUPABASE_ANON_KEY`

**After change:**
- Reload extension
- Verify sync: Check `chrome.storage.local.get('rewardly_cards_cache')`

---

## Data Format

### Supabase Schema (Raw)
```javascript
{
  id: "uuid",
  card_key: "amex-cobalt",
  name: "American Express Cobalt Card",
  issuer: "American Express",
  reward_currency: "points",
  base_reward_rate: 1.0,
  point_valuation: 2.0,  // cents per point
  annual_fee: 155.88,
  category_rewards: [
    { category: "groceries", multiplier: 5.0, reward_unit: "multiplier" }
  ]
}
```

### Extension Format (After Transform)
```javascript
{
  id: "amex-cobalt",
  name: "American Express Cobalt Card",
  issuer: "American Express",
  rewardType: "points",
  baseRewardRate: 1.0,
  pointValuation: 2.0,
  annualFee: 155.88,
  
  // NEW format (array) — for calculations
  categoryRewards: [
    { category: "groceries", rewardRate: 5.0 }
  ],
  
  // LEGACY format (object) — for UI
  categories: {
    groceries: {
      multiplier: 5.0,
      pointValue: 0.02,          // 2¢ in dollars
      effectiveCashback: 0.10    // 10% as decimal (0.10)
    },
    general: {
      multiplier: 1.0,
      pointValue: 0.02,
      effectiveCashback: 0.02    // 2% as decimal (0.02)
    }
  }
}
```

**⚠️ Important:** UI code multiplies `effectiveCashback` by 100 to display as percentage

---

## Calculation Reference

### Cashback Cards
- Database: `multiplier = 1.0` (means 1%)
- Extension: `effectiveCashback = 1.0 / 100 = 0.01` (decimal)
- Display: `0.01 × 100 = 1.0%`

### Points Cards
- Database: `multiplier = 5.0`, `point_valuation = 2.0` cents
- Extension: `effectiveCashback = 5.0 × (2.0 / 100) = 0.10` (decimal)
- Display: `0.10 × 100 = 10.0%`

**Formula:**
```javascript
// Cashback
effectiveCashback = multiplier / 100

// Points
effectiveCashback = multiplier × (pointValuation / 100)
```

---

## Debugging

### Cards Not Showing Up

**Check:**
1. Service worker console: `chrome.storage.local.get('rewardly_cards_cache')`
2. Expected: `{source: "supabase", cards: [...393 items]}`
3. If empty: Force sync in service worker console: `syncDataFromAPI()`

### Onboarding Shows Wrong Count

**Check:**
1. Open onboarding
2. Console: `allCards.length`
3. Expected: 393
4. If 47: Check if `lib/supabase.js` is loaded (script tag in onboarding.html)

### Calculations Wrong

**Check:**
1. Console: `cardsData.cards[0]`
2. Verify both `categoryRewards[]` and `categories{}` exist
3. Test: `calculateEffectiveCashback(card, 'groceries')`
4. Compare with rewardly.ca result

### Supabase Connection Failed

**Check:**
1. Network tab: Look for `https://zdlozhpmqrtvvhdzbmrv.supabase.co` requests
2. Check response status (should be 200)
3. Verify API key is valid
4. Fallback should use bundled data (47 cards)

---

## File Reference

### Core Logic
| File | Purpose | Dependencies |
|------|---------|--------------|
| `lib/supabase.js` | Fetch & transform Supabase data | None |
| `lib/best-card.js` | Rank cards by category | `lib/supabase.js` |
| `background/service-worker.js` | Sync data every 24h | `lib/supabase.js` |

### UI Components
| File | Purpose | Loads Cards? |
|------|---------|--------------|
| `onboarding/onboarding.js` | Card picker during setup | ✅ Yes |
| `popup/popup.js` | Main extension popup | ✅ Yes |
| `content/content-script.js` | Merchant recommendations | ✅ Yes |
| `options/options.js` | Settings page | ✅ Yes |

### Tests
| File | Purpose |
|------|---------|
| `tests/verify-supabase-integration.js` | Test Supabase fetch & transform |
| `tests/final-audit.js` | Comprehensive audit |

---

## Monitoring

### What to Monitor

1. **Sync Success Rate**
   - Check service worker logs for "Data synced from Supabase"
   - Alert if falls below 95%

2. **Card Count Stability**
   - Should be 393+ (as of 2026-03-21)
   - Alert if drops below 300

3. **Calculation Accuracy**
   - Spot-check: Amex Cobalt groceries = 10%
   - Compare with rewardly.ca

4. **Cache Hit Rate**
   - Check logs for "Loaded from Supabase cache"
   - Should be >95% after first load

---

## Version Control

### When to Bump Version

**Major (1.x.x → 2.x.x):**
- Breaking changes to calculation logic
- Supabase schema change requiring migration

**Minor (x.1.x → x.2.x):**
- New features (e.g., loyalty programs)
- Non-breaking calculation improvements

**Patch (x.x.1 → x.x.2):**
- Bug fixes
- Performance improvements
- Data updates (new cards)

---

## Emergency Rollback

If Supabase integration breaks:

1. **Immediate:** Extension falls back to `data/cards.json` (47 cards)
2. **Fix:** Revert `lib/supabase.js` to known-good version
3. **Test:** `node tests/verify-supabase-integration.js`
4. **Deploy:** Update extension

**Rollback commits:**
- Audit fix: [This commit]
- Pre-audit: [Previous working version]

---

## Contact

**Supabase Project:** zdlozhpmqrtvvhdzbmrv  
**Database URL:** https://zdlozhpmqrtvvhdzbmrv.supabase.co  
**Main App:** https://rewardly.ca  
**Extension:** Chrome Web Store (link TBD)

**For questions:**
- Check AUDIT-2026-03-21.md for full context
- Run tests: `node tests/final-audit.js`
- Review calculation logic: `lib/supabase.js`
