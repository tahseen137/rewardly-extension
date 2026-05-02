# Screenshot Guide for Chrome Web Store Submission

## Required: 5 Screenshots (1280x800px)

### Screenshot 1: Onboarding Welcome
**What to capture:**
- Extension onboarding page (first screen)
- "Welcome to Rewardly" heading
- Brief value proposition
- "Get Started" button

**How to capture:**
1. Load unpacked extension in Chrome:
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `/Users/clawdbot/.openclaw/workspace/rewardly-extension`
2. Click extension icon → Click "Get Started" if you haven't onboarded
3. Navigate to the onboarding URL: `chrome-extension://[YOUR-EXTENSION-ID]/onboarding/onboarding.html`
4. Use CMD+SHIFT+4 (Mac) or Snipping Tool (Windows)
5. Capture the full browser window at 1280x800px

**Alternative:** Use browser dev tools to set viewport to 1280x800, then screenshot.

---

### Screenshot 2: Card Selection
**What to capture:**
- Onboarding step where user selects their credit cards
- Grid of popular Canadian cards (Amex Cobalt, TD Aeroplan, etc.)
- Search functionality visible
- "Next" button at bottom

**How to capture:**
1. In onboarding flow, advance to "Select Your Credit Cards" step
2. Select 2-3 cards (e.g., Amex Cobalt, RBC Avion, Scotiabank Passport)
3. Capture at 1280x800px

---

### Screenshot 3: Merchant Popup (Loblaws.ca)
**What to capture:**
- Floating Rewardly popup on loblaws.ca showing best card recommendation
- Clear view of "Use Amex Cobalt → 10.5% back" or similar
- Merchant logo visible in popup
- "View All Cards" button

**How to capture:**
1. Visit https://www.loblaws.ca
2. Extension popup should appear automatically (bottom-right by default)
3. Capture the popup + enough of the page to show context
4. Resize to 1280x800px

**Backup:** If loblaws.ca doesn't trigger, try:
- https://www.realcanadiansuperstore.ca
- https://www.shoppersdrugmart.ca

---

### Screenshot 4: Savings Dashboard
**What to capture:**
- Extension popup opened (click extension icon)
- "Savings" tab selected
- Summary showing total earnings, breakdown by merchant
- Sage icon and branding visible

**How to capture:**
1. Visit any merchant site (or stay on loblaws.ca)
2. Click the Rewardly extension icon in Chrome toolbar
3. Switch to "Savings" tab
4. Capture the popup window at 1280x800px
   - **Note:** Popup is small, so capture with surrounding browser chrome visible OR use browser dev tools to zoom/resize

---

### Screenshot 5: Checkout Detection
**What to capture:**
- Extension popup showing "Checkout detected" feature
- Best card recommendation highlighted
- Checkout page visible in background (e.g., Amazon.ca cart)

**How to capture:**
1. Go to https://www.amazon.ca
2. Add any item to cart
3. Go to cart or checkout
4. Click Rewardly extension icon
5. Popup should show enhanced UI with "Checkout detected" badge or special styling
6. Capture at 1280x800px

**Alternative checkout pages:**
- https://www.bestbuy.ca/cart
- https://www.walmart.ca/cart

---

## Tips for Great Screenshots

### Sizing
- **Target:** 1280x800px (16:10 ratio)
- **Minimum:** 640x400px (same ratio)
- Use Preview (Mac) or Paint (Windows) to resize if needed
- Maintain aspect ratio to avoid distortion

### Content
- ✅ Show real functionality, not mockups
- ✅ Use realistic data (but no personal/sensitive info)
- ✅ Good lighting/contrast
- ✅ Clear, legible text
- ❌ No placeholder text ("Lorem ipsum", "Coming soon")
- ❌ No broken UI elements
- ❌ No debug/console overlays

### Browser Chrome
- **Option A:** Include browser UI (address bar, tabs) for context
- **Option B:** Crop to just extension content for cleaner look
- Either works — be consistent across all 5 screenshots

### File Format
- Save as PNG (best quality)
- Name sequentially: `screenshot-1-onboarding.png`, `screenshot-2-cards.png`, etc.
- Store in `/rewardly-extension/store/screenshots/`

---

## Automation Script (Optional)

If you want to automate screenshot capture:

```bash
#!/bin/bash
# Requires: Chrome running with extension loaded

# Get extension ID
EXTENSION_ID=$(ls /Users/clawdbot/.openclaw/workspace/rewardly-extension-release/*.crx | grep -Eo 'chrome-extension://[a-z]+')

# Screenshot 1: Onboarding
open "chrome-extension://$EXTENSION_ID/onboarding/onboarding.html"
sleep 2
screencapture -x store/screenshots/screenshot-1-onboarding.png

# Screenshot 2: Card selection
# (Manual navigation required)

# Screenshot 3: Merchant popup
open "https://www.loblaws.ca"
sleep 3
screencapture -x store/screenshots/screenshot-3-merchant.png

# ... etc
```

**Note:** Full automation is tricky. Manual capture is recommended for best results.

---

## After Screenshots Are Captured

1. **Review:**
   - Open each screenshot
   - Check for sensitive data (credit card numbers, names, addresses)
   - Verify dimensions (1280x800px)
   - Ensure clarity (no blurry text)

2. **Optimize:**
   - Use TinyPNG or ImageOptim to reduce file size
   - Keep under 500KB each (Chrome Web Store recommendation)

3. **Upload:**
   - Go to Chrome Web Store Developer Dashboard
   - Click "Store listing" tab
   - Drag and drop screenshots in order
   - Add captions (optional but recommended)

---

## Screenshot Captions (Optional)

1. **Onboarding Welcome:** "Get started in under 60 seconds"
2. **Card Selection:** "Add your credit cards — we'll find the best one for every purchase"
3. **Merchant Popup:** "Instant recommendations while you shop"
4. **Savings Dashboard:** "Track your earnings and optimize over time"
5. **Checkout Detection:** "Never forget to use the right card at checkout"

---

**Need help?** Ping Gandalf or email support@rewardly.ca
