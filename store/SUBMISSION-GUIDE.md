# Chrome Web Store Submission Guide

## Prerequisites
- [ ] Chrome Developer account ($5 one-time fee)
- [ ] Rewardly extension tested and working
- [ ] All assets prepared (screenshots, icons, descriptions)

## Step 1: Create Chrome Developer Account
1. Go to https://chrome.google.com/webstore/devconsole
2. Sign in with your Google account (recommend using clawdbot@gmail.com or Aragorn's personal account)
3. Pay the $5 one-time developer fee
4. Agree to the Chrome Web Store Developer Agreement

## Step 2: Prepare Extension Package
1. Navigate to extension directory:
   ```bash
   cd /Users/clawdbot/.openclaw/workspace/rewardly-extension
   ```

2. Create a production build (remove test files):
   ```bash
   mkdir -p ../rewardly-extension-release
   rsync -av --exclude='tests' --exclude='node_modules' --exclude='.git' --exclude='*.md' . ../rewardly-extension-release/
   ```

3. Zip the extension:
   ```bash
   cd ../rewardly-extension-release
   zip -r rewardly-extension-v1.0.0.zip .
   ```

## Step 3: Prepare Screenshots
Take 5 screenshots (1280x800 or 640x400 recommended):

1. **Onboarding welcome screen**
   - Open `chrome-extension://[id]/onboarding/onboarding.html`
   - Capture step 1 (Welcome to Rewardly)

2. **Card selection screen**
   - Capture step 2 (Select Your Credit Cards)

3. **Popup showing best card recommendation**
   - Visit loblaws.ca
   - Capture the floating popup showing "Use Amex Cobalt → 10.5% back"

4. **Savings dashboard**
   - Open extension popup
   - Switch to Savings tab
   - Capture the savings dashboard

5. **Checkout detection**
   - Visit any checkout page (e.g., amazon.ca/cart)
   - Capture the enhanced popup with "Checkout detected" badge

**Screenshot tips:**
- Use CMD+SHIFT+4 on Mac to capture specific areas
- Resize to exactly 1280x800px using Preview or online tool
- Save as PNG for best quality
- No sensitive/personal info visible

## Step 4: Prepare Promotional Images
Create a promotional tile (440x280px):
- Use Canva, Figma, or any design tool
- Feature: Rewardly logo + "Your Best Card at Every Checkout"
- Include maple leaf 🍁 for Canadian theme
- Save as PNG

Optional: Create a marquee (1400x560px) for featured listing

## Step 5: Upload to Chrome Web Store
1. Go to https://chrome.google.com/webstore/devconsole
2. Click "New Item"
3. Upload `rewardly-extension-v1.0.0.zip`
4. Fill in the listing details:

### Product Details
- **Extension name:** Rewardly
- **Summary:** (copy from `store/short-description.txt`)
- **Description:** (copy from `store/description.txt`)
- **Category:** Shopping
- **Language:** English (Canada)

### Privacy
- **Single purpose:** "Helps users choose the best credit card for online purchases"
- **Permission justification:**
  - `storage`: "Store user's selected credit cards and loyalty programs locally"
  - `activeTab`: "Detect which merchant the user is shopping at to show relevant card recommendations"
- **Host permission justification (`https://rewardly.ca/*`):** "Fetch updated credit card earn rates and merchant data from our API"
- **Are you using remote code?** No
- **Data usage:** "This extension stores user's credit card preferences locally. No personal data is collected or transmitted to external servers."

### Store Listing
- **Icon:** Upload `assets/icons/icon-128.png`
- **Screenshots:** Upload the 5 screenshots prepared in Step 3
- **Promotional images:** Upload the 440x280px tile (and optional marquee)
- **Official website:** https://rewardly.ca
- **Privacy policy:** https://rewardly.ca/privacy-policy.html
  - (Upload `privacy-policy.html` to rewardly.ca first)

### Distribution
- **Visibility:** Public
- **Regions:** Canada (primary), can expand to US later if desired
- **Pricing:** Free

## Step 6: Submit for Review
1. Review all fields carefully
2. Click "Submit for Review"
3. Review typically takes 1-3 business days
4. Monitor email for approval/rejection notices

## Step 7: After Approval
1. Test the live extension by installing from Chrome Web Store
2. Share the listing URL:
   ```
   https://chrome.google.com/webstore/detail/rewardly/[EXTENSION_ID]
   ```
3. Add "Add to Chrome" button to rewardly.ca landing page
4. Share on Reddit (r/PersonalFinanceCanada, r/churningcanada), Twitter, ProductHunt

## Common Rejection Reasons (and How to Avoid)
- **Keyword stuffing in description:** Use natural language, don't repeat "credit card" 50 times
- **Misleading functionality:** Make sure description matches what the extension actually does
- **Privacy policy missing:** Ensure privacy-policy.html is live at rewardly.ca
- **Permissions not justified:** We already justified all permissions in Step 5
- **Broken functionality:** Test the extension thoroughly before submitting

## Updating the Extension
For future updates:
1. Increment version in `manifest.json` (e.g., 1.0.0 → 1.1.0)
2. Create new zip following Step 2
3. Go to Chrome Web Store Developer Dashboard
4. Click on Rewardly listing → "Package" tab
5. Upload new zip
6. Click "Submit for Review"

---

## Checklist Before Submission
- [ ] Manifest version is 1.0.0
- [ ] All 92+ tests passing
- [ ] Privacy policy live at rewardly.ca/privacy-policy.html
- [ ] 5 screenshots prepared (1280x800px)
- [ ] Promotional tile created (440x280px)
- [ ] Extension tested in clean Chrome profile (fresh install simulation)
- [ ] No console errors on major sites (loblaws.ca, amazon.ca, shoppers.ca)
- [ ] Onboarding flow works
- [ ] Card selection works
- [ ] Popup appears on merchant sites
- [ ] Savings tracking works
- [ ] Settings persist
- [ ] Extension icon displays correctly

---

**Need help?** Email support@rewardly.ca or ping Gandalf in Telegram.
