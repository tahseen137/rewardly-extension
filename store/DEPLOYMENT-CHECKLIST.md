# Rewardly Extension - Chrome Web Store Deployment Checklist

## Status: Ready for Submission 🚀

All preparation work is complete. This checklist guides Aragorn through final deployment steps.

---

## Phase 1: Deploy Privacy Policy (5 minutes)

### ✅ File Ready
- Privacy policy exists at: `/rewardly/public/privacy-policy.html`
- Already copied from extension directory

### Action Required:
```bash
# Navigate to project
cd /Users/clawdbot/.openclaw/workspace/rewardly

# Deploy to production
vercel --prod

# Verify deployment
curl -I https://rewardly.ca/privacy-policy.html
# Should return: 200 OK
```

**Expected URL:** https://rewardly.ca/privacy-policy.html

---

## Phase 2: Create Visual Assets (30 minutes)

### Task 1: Take 5 Screenshots
📝 **Guide:** `store/SCREENSHOT-GUIDE.md`

**Checklist:**
- [ ] Load extension in Chrome (`chrome://extensions/` → Load unpacked)
- [ ] Screenshot 1: Onboarding welcome (1280×800px)
- [ ] Screenshot 2: Card selection screen (1280×800px)
- [ ] Screenshot 3: Merchant popup on loblaws.ca (1280×800px)
- [ ] Screenshot 4: Savings dashboard (1280×800px)
- [ ] Screenshot 5: Checkout detection (1280×800px)
- [ ] Save as PNG in `store/screenshots/`
- [ ] Verify no personal info visible
- [ ] Check file size <500KB each

**Tools:**
- Mac: CMD+SHIFT+4
- Windows: Snipping Tool
- Browser dev tools: Set viewport to 1280×800

---

### Task 2: Create Promotional Tile (440×280px)
📝 **Spec:** `store/PROMO-TILE-SPEC.md`

**Options:**
1. **Canva (Easiest):** https://canva.com → Custom size 440×280px
2. **Figma:** Import assets, design, export PNG
3. **HTML method:** Use `promo-tile.html` template in spec → screenshot

**Design requirements:**
- Sage icon (center-top)
- Headline: "Your Best Card at Every Checkout"
- Subtext: "🍁 Made for Canada"
- Background: White or light gradient
- Colors: #22c55e (green), #ef4444 (red accent)

**Deliverable:**
- Save as: `store/promo-tile-440x280.png`
- Format: PNG
- Size: <300KB

---

## Phase 3: Create Chrome Developer Account (10 minutes)

### Requirements:
- Google account (recommend: your main Gmail)
- $5 USD (one-time fee)
- Credit card

### Steps:
1. Go to: https://chrome.google.com/webstore/devconsole
2. Sign in with Google
3. Pay $5 developer registration fee
4. Accept Chrome Web Store Developer Agreement
5. ✅ Account is now active

---

## Phase 4: Package Extension (5 minutes)

```bash
# Create release directory
cd /Users/clawdbot/.openclaw/workspace
mkdir -p rewardly-extension-release

# Copy files (exclude tests and docs)
rsync -av \
  --exclude='tests' \
  --exclude='node_modules' \
  --exclude='.git' \
  --exclude='*.md' \
  --exclude='DAY-*.md' \
  --exclude='AUDIT-*.md' \
  rewardly-extension/ rewardly-extension-release/

# Create ZIP
cd rewardly-extension-release
zip -r ../rewardly-extension-v1.0.0.zip .

# Verify ZIP contents
unzip -l ../rewardly-extension-v1.0.0.zip | head -20
```

**Deliverable:** `rewardly-extension-v1.0.0.zip` (should be 200-400KB)

---

## Phase 5: Submit to Chrome Web Store (20 minutes)

### Step 1: Upload Extension
1. Go to: https://chrome.google.com/webstore/devconsole
2. Click **"New Item"**
3. Upload `rewardly-extension-v1.0.0.zip`
4. Wait for upload to complete

---

### Step 2: Fill Product Details

#### Store Listing Tab

**Extension Name:**
```
Rewardly
```

**Summary (132 chars max):**
```
Maximize credit card rewards for every online purchase. Rewardly tells you which card to use for maximum value on Canadian merchants.
```
*(Copy from `store/short-description.txt`)*

**Description:**
```
[Copy full text from store/description.txt]
```

**Category:**
```
Shopping
```

**Language:**
```
English (Canada)
```

---

### Step 3: Privacy Tab

**Single Purpose:**
```
Helps users choose the best credit card for online purchases
```

**Permission Justifications:**

1. **`storage`:**
   ```
   Store user's selected credit cards and loyalty programs locally
   ```

2. **`activeTab`:**
   ```
   Detect which merchant the user is shopping at to show relevant card recommendations
   ```

3. **Host permission `https://rewardly.ca/*`:**
   ```
   Fetch updated credit card earn rates and merchant data from our API
   ```

**Are you using remote code?**
```
No
```

**Data Usage:**
```
This extension stores user's credit card preferences locally. No personal data is collected or transmitted to external servers. All processing happens on the user's device.
```

---

### Step 4: Store Listing Assets

**Icon:**
- Upload: `assets/icons/icon-128.png`

**Screenshots:**
- Upload all 5 screenshots from Phase 2 (in order)
- Optional: Add captions from `SCREENSHOT-GUIDE.md`

**Promotional Tile:**
- Upload: `store/promo-tile-440x280.png`

**Official Website:**
```
https://rewardly.ca
```

**Privacy Policy:**
```
https://rewardly.ca/privacy-policy.html
```
*(Verify this URL is live before submitting)*

---

### Step 5: Distribution Settings

**Visibility:**
```
Public
```

**Regions:**
```
Canada (primary)
```
*Can expand to USA later if desired*

**Pricing:**
```
Free
```

---

### Step 6: Submit for Review

1. **Review all fields** — ensure nothing is blank
2. Click **"Submit for Review"**
3. Confirmation: "Your item has been submitted"

**Timeline:**
- Typical review: 1-3 business days
- Monitor email for updates
- Check dashboard for status

---

## Phase 6: After Approval (Post-Launch)

### Step 1: Test Live Extension
1. Uninstall local version
2. Go to approved Chrome Web Store listing
3. Click "Add to Chrome"
4. Run through onboarding
5. Test on loblaws.ca, amazon.ca, bestbuy.ca

### Step 2: Update Landing Page

**Add Install Button:**
```html
<!-- Add to rewardly.ca landing page -->
<a href="https://chrome.google.com/webstore/detail/rewardly/[EXTENSION_ID]" 
   class="install-button">
  <img src="/assets/chrome-web-store-badge.png" alt="Available in the Chrome Web Store">
</a>
```

**Or simple button:**
```html
<a href="https://chrome.google.com/webstore/detail/rewardly/[EXTENSION_ID]"
   class="btn btn-primary">
  🛒 Add to Chrome - Free
</a>
```

### Step 3: Launch Announcement

**Share on:**
- [ ] Twitter (@Tahseen_Rahman)
- [ ] Reddit (r/PersonalFinanceCanada, r/churningcanada)
- [ ] ProductHunt (prepare separate launch)
- [ ] Telegram (personal network)

**Sample tweet:**
```
🚀 Rewardly is now live on the Chrome Web Store!

Never leave rewards on the table. Our extension tells you which credit card to use for maximum value on every purchase.

🍁 Made for Canadian shoppers
💳 242 cards covered
🔒 Private (all processing on your device)

Try it: [Chrome Web Store URL]
```

---

## Common Issues & Solutions

### Issue: "Manifest v3 validation failed"
- Check `manifest.json` syntax
- Ensure version is valid (e.g., "1.0.0")
- Verify all required fields present

### Issue: "Privacy policy not accessible"
- Verify `curl -I https://rewardly.ca/privacy-policy.html` returns 200
- Check for typos in URL
- Ensure Vercel deployment succeeded

### Issue: "Screenshots do not meet requirements"
- Resize to exactly 1280×800px or 640×400px
- Save as PNG (not JPEG)
- File size under 500KB each

### Issue: "Extension does not work after upload"
- Verify ZIP contains all necessary files
- Check that `manifest.json` is at root of ZIP
- Test locally first with "Load unpacked"

### Issue: "Rejected for keyword stuffing"
- Edit description to sound more natural
- Remove repetitive phrases
- Resubmit with revised copy

---

## Support Contacts

**Chrome Web Store Support:**
- Dashboard: https://chrome.google.com/webstore/devconsole
- Help: https://support.google.com/chrome_webstore

**Internal:**
- Gandalf (technical): Telegram
- CEO Aragorn (product): Telegram

---

## Timeline Estimate

| Phase | Time | Who |
|-------|------|-----|
| Deploy privacy policy | 5 min | Aragorn or Gandalf |
| Take screenshots | 30 min | Aragorn |
| Create promo tile | 15-30 min | Aragorn or designer |
| Create dev account | 10 min | Aragorn |
| Package extension | 5 min | Gandalf |
| Submit to store | 20 min | Aragorn |
| **Total active work** | **1.5-2 hours** | |
| Chrome review | 1-3 days | Google |

---

## Files Reference

All required files are in `/Users/clawdbot/.openclaw/workspace/rewardly-extension/store/`:

- [x] `SUBMISSION-GUIDE.md` — Original comprehensive guide
- [x] `SCREENSHOT-GUIDE.md` — Detailed screenshot instructions
- [x] `PROMO-TILE-SPEC.md` — Promotional tile design spec
- [x] `DEPLOYMENT-CHECKLIST.md` — This file (step-by-step checklist)
- [x] `description.txt` — Full store listing description
- [x] `short-description.txt` — Summary (132 chars)

**Privacy policy:**
- `/rewardly/public/privacy-policy.html` (ready for deployment)

**Extension package:**
- `/rewardly-extension/` (source)
- `/rewardly-extension-v1.0.0.zip` (to be created in Phase 4)

---

✅ **Status: All prep work complete. Ready for Aragorn to execute submission.**

**Next action:** Aragorn deploys privacy policy + takes screenshots + submits extension.
