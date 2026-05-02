# Day 3 Features — Visual Reference

## 1. Checkout Detection

### URL Patterns Detected
```
✓ /checkout
✓ /cart
✓ /payment
✓ /pay
✓ /order
✓ /billing
✓ /purchase
✓ /basket
✓ /bag
✓ /confirm
```

### DOM Patterns Detected
```
✓ input[autocomplete="cc-number"]
✓ input[autocomplete="cc-exp"]
✓ input[name*="card"]
✓ input[name*="cvv"]
✓ iframe[src*="stripe"]
✓ iframe[src*="paypal"]
✓ [class*="payment"]
✓ [id*="checkout"]
```

---

## 2. Popup Modes

### Normal Page Mode
```
┌────────────────────────────┐
│ 💳 Rewardly              × │
├────────────────────────────┤
│ Loblaws                    │
│ Best card: Amex Cobalt     │
│                            │
│         10.5% back         │
│                            │
│ American Express • Amex    │
│                            │
│ See all 3 cards ▼          │
│                            │
│ Don't show on this site    │
└────────────────────────────┘
  Width: 320px
  Bottom-right corner
  Compact, subtle
```

### Checkout Mode (with cart total)
```
┌──────────────────────────────────┐
│ 💳 Rewardly                    × │
├──────────────────────────────────┤
│ 💰 CHECKOUT DETECTED             │
│ Loblaws                          │
│ Best card: Amex Cobalt           │
│                                  │
│          10.5% back              │
│                                  │
│ 5x points = 10.5¢/$ back         │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Earn $4.20 on this $40       │ │
│ │ purchase                     │ │
│ └──────────────────────────────┘ │
│                                  │
│ American Express • Amex          │
│                                  │
│ See all 3 cards ▼                │
│                                  │
│ Don't show on this site          │
└──────────────────────────────────┘
  Width: 360px
  Larger shadow
  Prominent savings estimate
  Earn rate breakdown
```

---

## 3. Extension Badge

### Badge Text (Abbreviations)
```
Card Name                    → Badge
─────────────────────────────────────
Amex Cobalt                  → AC
American Express Gold        → AG
Amex Platinum                → AP
TD Aeroplan Visa Infinite    → AV
Scotiabank Gold Amex         → AG
CIBC Dividend Visa           → CD
RBC Avion                    → RA
```

### Badge Colors
```
Cashback Rate    Color       Visual
──────────────────────────────────────
≥ 5%             #10b981     🟢 Green
2–4.9%           #f59e0b     🟡 Yellow
< 2%             #6b7280     ⚪ Gray
```

### Badge Position
```
Browser Toolbar
┌────────────────────────────────┐
│  [< >]  loblaws.ca/checkout    │
├────────────────────────────────┤
│                                │
│  [Extensions]                  │
│    💳 AC  ← Badge shows here   │
│    🔒                          │
│    📧                          │
└────────────────────────────────┘
```

---

## 4. Settings Page

```
┌─────────────────────────────────────────┐
│  💳 Rewardly Settings                   │
│  Customize your card recommendation     │
│  experience                             │
├─────────────────────────────────────────┤
│                                         │
│  General Settings                       │
│  ┌───────────────────────────────────┐ │
│  │ ●──○  Enable recommendations      │ │
│  │       Show card recommendations   │ │
│  │       on merchant pages           │ │
│  │                                   │ │
│  │ ○──●  Show only on checkout pages│ │
│  │       Only display popup when    │ │
│  │       you're about to purchase   │ │
│  └───────────────────────────────────┘ │
│                                         │
│  Your Cards                             │
│  Manage the credit cards you want       │
│  recommendations for                    │
│  ┌───────────────────────────────────┐ │
│  │ Amex Cobalt                       │ │
│  │ American Express                  │ │
│  │                                   │ │
│  │ TD Aeroplan Visa Infinite         │ │
│  │ TD                                │ │
│  └───────────────────────────────────┘ │
│  [Manage Cards]                         │
│                                         │
│  Blacklisted Sites                      │
│  Sites where Rewardly won't show        │
│  recommendations                        │
│  ┌───────────────────────────────────┐ │
│  │ example.com                    ×  │ │
│  │ spam.ca                        ×  │ │
│  └───────────────────────────────────┘ │
│                                         │
│  About                                  │
│  Visit rewardly.ca | Privacy Policy    │
│  GitHub                                 │
│  Version 0.1.0                          │
└─────────────────────────────────────────┘
```

---

## 5. Dark Mode

### Normal (Light)
```
Background: white (#ffffff)
Text: dark gray (#1f2937)
Border: light gray (#e5e7eb)
Savings badge: light green (#d1fae5)
```

### Dark Mode
```
Background: dark gray (#1f2937)
Text: near white (#f9fafb)
Border: darker gray (#374151)
Savings badge: dark green (#065f46)
```

Automatically detects via `prefers-color-scheme: dark`

---

## 6. User Flows

### Flow 1: Normal Shopping
```
1. User visits loblaws.ca/products/apples
   → Popup appears (small, 320px)
   → Shows: "Use Amex Cobalt → 10.5% back"

2. User dismisses popup (clicks ×)
   → Popup fades out

3. User continues browsing
   → Popup doesn't re-appear on same page
```

### Flow 2: Checkout with Savings
```
1. User visits amazon.ca/checkout
   → Popup appears (large, 360px)
   → Shows: "💰 Checkout detected"
   → Shows: "Earn $4.20 on this $40 purchase"

2. User sees best card recommendation
   → Clicks "See all 3 cards"
   → Expands list showing all cards ranked

3. Auto-hide after 10 seconds
   → Popup fades out smoothly
```

### Flow 3: Blacklist Site
```
1. User visits spam.com
   → Popup appears

2. User clicks "Don't show on this site"
   → Popup closes
   → spam.com added to blacklist
   → Persisted to chrome.storage.sync

3. User revisits spam.com later
   → No popup appears
   → Badge still updates (but hidden)

4. User removes from blacklist via settings
   → Popup will appear again on next visit
```

### Flow 4: Settings Management
```
1. User clicks extension icon → Details → Options
   → Settings page opens

2. User toggles "Show only on checkout pages"
   → Settings saved

3. User visits normal product page
   → No popup appears (checkoutOnly mode)

4. User visits checkout page
   → Popup appears (checkoutOnly mode allows this)
```

---

## 7. Animations

### Slide-in (on show)
```
From: translateY(20px), opacity 0
To:   translateY(0), opacity 1
Duration: 300ms ease-out
```

### Fade-out (on hide)
```
From: translateY(0), opacity 1
To:   translateY(20px), opacity 0
Duration: 300ms ease
```

### Expand/Collapse (card list)
```
Display: none ↔ block
No animation (instant)
Button text: "See all X cards ▼" ↔ "Hide other cards ▲"
```

---

## 8. Data Flow

```
Page Load
  ↓
Content Script Init
  ↓
chrome.storage.sync.get(['rewardly_settings', 'selectedCards'])
  ↓
if (!settings.enabled) → EXIT
  ↓
if (isBlacklisted(hostname)) → EXIT
  ↓
checkoutContext = getCheckoutContext()
  ↓
if (settings.checkoutOnly && !checkoutContext.isCheckout) → EXIT
  ↓
merchant = detectMerchant()
  ↓
rankedCards = rankCards(userCards, merchant.category)
  ↓
bestCard = rankedCards[0]
  ↓
chrome.runtime.sendMessage({ action: 'updateBadge', text, color })
  ↓
createRecommendationPopup(merchant, bestCard, rankedCards, checkoutContext)
  ↓
setTimeout(autoHide, 10000)
```

---

## 9. Storage Schema

### chrome.storage.sync (User Preferences)
```json
{
  "selectedCards": [
    "amex-cobalt",
    "td-aeroplan",
    "cibc-dividend"
  ],
  "rewardly_settings": {
    "enabled": true,
    "checkoutOnly": false,
    "blacklist": [
      "example.com",
      "spam.ca"
    ]
  }
}
```

### chrome.storage.local (Data Cache)
```json
{
  "rewardly_cards_cache": {
    "version": "1.0",
    "lastUpdated": "2026-03-21",
    "cards": [ /* 47 cards */ ]
  },
  "rewardly_merchants_cache": {
    "version": "1.0",
    "lastUpdated": "2026-03-21",
    "merchants": { /* 240 merchants */ }
  },
  "last_sync": 1710993600000
}
```

---

## 10. Edge Cases Handled

### Checkout Detection
```
✓ Subdomains: shop.loblaws.ca/checkout
✓ Query params: example.com/checkout?step=1
✓ Case-insensitive: /CHECKOUT, /Cart, /Payment
✓ False positives: /about-checkout → ignored (word boundary)
✓ Payment forms hidden: combined with URL check
```

### Cart Total Parsing
```
✓ $42.99 → 42.99
✓ $1,234.56 → 1234.56
✓ Total: 99.00 → 99.00
✓ $0.50 → null (too small)
✓ $200,000 → null (too large)
✓ No price found → null (graceful fallback)
```

### Blacklist Matching
```
✓ example.com matches example.com
✓ shop.example.com matches example.com (subdomain)
✓ www.example.com matches example.com (www prefix)
✓ notexample.com does NOT match example.com
```

### Badge Abbreviations
```
✓ "Amex Cobalt" → AC (special case)
✓ "TD Aeroplan Visa" → AV (first 2 meaningful words)
✓ "RBC Avion" → RA (fallback: first 2 chars)
✓ Handles: multi-word names, short names, special chars
```

---

**End of Day 3 Features Reference**
