# Promotional Tile Specification (440x280px)

## Required for Chrome Web Store

### Dimensions
- **Size:** 440px width × 280px height
- **Format:** PNG (recommended) or JPEG
- **Max file size:** 1MB (aim for <300KB)

### Design Requirements

#### Layout
```
┌──────────────────────────────────────────────┐
│                                              │
│        [Rewardly Logo/Icon]                  │
│                                              │
│     Your Best Card at Every Checkout        │
│                                              │
│              🍁 Made for Canada              │
│                                              │
└──────────────────────────────────────────────┘
```

#### Colors
- **Primary:** #22c55e (Rewardly green)
- **Secondary:** #ef4444 (Accent red)
- **Background:** White or light gradient (#f9fafb → #ffffff)
- **Text:** #1f2937 (dark gray)

#### Typography
- **Headline:** "Your Best Card at Every Checkout"
  - Font: Inter Bold or SF Pro Display Bold
  - Size: 28-32px
  - Color: #1f2937
- **Subtext:** "Made for Canada 🍁"
  - Font: Inter Regular or SF Pro Display Regular
  - Size: 16-18px
  - Color: #6b7280 (lighter gray)

#### Logo/Icon
- Use Sage (mascot) icon from `assets/icons/sage-icon.svg` or `icon-128.png`
- Position: Center-top
- Size: 80-100px
- Include subtle drop shadow for depth

#### Visual Elements
- Subtle card illustrations in background (optional)
- Maple leaf 🍁 to emphasize Canadian focus
- Clean, modern design
- Avoid clutter — keep it simple

---

## Design Options

### Option A: Minimalist
- White background
- Sage icon center-top (100px)
- Headline below icon
- Small maple leaf bottom-right

### Option B: Gradient Background
- Linear gradient: #f9fafb (top) → #e5e7eb (bottom)
- Sage icon with glow effect
- Headline overlaid on gradient
- Maple leaf watermark (large, low opacity)

### Option C: Split Design
```
┌───────────────┬──────────────────────────┐
│               │                          │
│  [Sage Icon]  │   Your Best Card         │
│   100x100     │   at Every Checkout      │
│               │   🍁 Made for Canada     │
└───────────────┴──────────────────────────┘
```

---

## Tools to Create

### Option 1: Canva (Easiest)
1. Go to canva.com
2. Create custom size: 440 × 280px
3. Use template: "App Icon" or start from scratch
4. Add text, logo, background
5. Download as PNG

**Canva Template URL:** https://www.canva.com/create/app-icons/

### Option 2: Figma (Pro)
1. Create 440×280 frame
2. Import assets from `rewardly-extension/assets/`
3. Add text layers with Inter font
4. Export as PNG @2x for Retina

### Option 3: HTML/CSS + Screenshot (Quick)
Create a simple HTML file:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Rewardly Promo Tile</title>
  <style>
    body {
      width: 440px;
      height: 280px;
      margin: 0;
      background: linear-gradient(180deg, #f9fafb 0%, #e5e7eb 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    .icon {
      width: 80px;
      height: 80px;
      margin-bottom: 20px;
      filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1));
    }
    .headline {
      font-size: 28px;
      font-weight: 700;
      color: #1f2937;
      text-align: center;
      margin: 0 20px;
      line-height: 1.3;
    }
    .subtext {
      font-size: 16px;
      color: #6b7280;
      margin-top: 12px;
    }
  </style>
</head>
<body>
  <img src="../assets/icons/icon-128.png" alt="Rewardly" class="icon">
  <div class="headline">Your Best Card at Every Checkout</div>
  <div class="subtext">🍁 Made for Canada</div>
</body>
</html>
```

1. Save as `promo-tile.html`
2. Open in Chrome
3. Set browser window to exactly 440×280 (use dev tools device toolbar)
4. Take screenshot (CMD+SHIFT+4)
5. Crop and save as PNG

---

## Copy to Use

### Headline Options
- "Your Best Card at Every Checkout" ⭐ (Recommended)
- "Never Leave Rewards on the Table"
- "Maximize Every Purchase"
- "242 Cards. One Smart Choice."

### Subtext Options
- "Made for Canada 🍁" ⭐ (Recommended)
- "Canadian Credit Card Optimizer"
- "For Canadian Shoppers"
- "Free. Private. Canadian."

---

## Checklist

- [ ] Dimensions: exactly 440×280px
- [ ] Format: PNG (transparent background if applicable)
- [ ] File size: under 300KB
- [ ] Logo/icon visible and clear
- [ ] Text legible (test at actual size, don't zoom)
- [ ] No personal/confidential info visible
- [ ] Follows Chrome Web Store content policies (no misleading claims)
- [ ] Looks good on both light and dark backgrounds

---

## After Creation

1. Save as `/rewardly-extension/store/promo-tile-440x280.png`
2. Preview at 100% zoom to verify clarity
3. Upload to Chrome Web Store Developer Dashboard → "Store listing" → "Promotional images"

---

## Optional: Marquee (1400×560px)

If you want a larger featured image (for potential featuring in Chrome Web Store):
- Follow same design principles
- Scale up to 1400×560px (same aspect ratio: 5:2)
- More space for additional visuals (e.g., screenshot of extension in action)

**Marquee spec:**
```
┌────────────────────────────────────────────────────────────┐
│                                                            │
│  [Sage Icon]   Your Best Card at Every Checkout           │
│                                                            │
│              [Mini Screenshot of Extension]               │
│                                                            │
│                        🍁 Made for Canada                  │
└────────────────────────────────────────────────────────────┘
```

---

**Need design help?** Ask Aragorn or hire a designer on Fiverr ($5-10 for simple app icon/tile).
