# Rewardly Extension — Merchant Detection Examples

This document shows how the extension detects merchants and recommends cards for real Canadian shopping scenarios.

---

## Example 1: Grocery Shopping at Loblaws

**User visits:** `https://www.loblaws.ca/food/fruits-vegetables/c/28000`

**Detection:**
- Domain extracted: `loblaws.ca`
- Merchant: Loblaws
- Category: `groceries`

**User's wallet:**
- American Express Cobalt Card
- Tangerine World Mastercard
- Simplii Financial Cash Back Visa

**Ranking:**
1. **American Express Cobalt Card** — 10.0% back (5x MR points @ 2¢/pt)
2. Tangerine World Mastercard — 2.0% back (groceries as selected category)
3. Simplii Financial Cash Back Visa — 1.5% back

**Popup shows:**
```
💳 Rewardly

Loblaws
Best card: American Express Cobalt Card
10.0% back
American Express • Amex

[See all 3 cards ▼]
```

---

## Example 2: Ordering Food on Uber Eats

**User visits:** `https://www.ubereats.com/ca/toronto`

**Detection:**
- Domain extracted: `ubereats.com`
- Merchant: Uber Eats
- Category: `dining` (subcategory: delivery)

**User's wallet:**
- American Express Cobalt Card
- Scotiabank Gold American Express
- CIBC Dividend Visa Infinite

**Ranking:**
1. **American Express Cobalt Card** — 10.0% back (5x MR points)
2. Scotiabank Gold American Express — 5.0% back (5x Scene+ points)
3. CIBC Dividend Visa Infinite — 4.0% back (4% on dining)

**Popup shows:**
```
💳 Rewardly

Uber Eats
Best card: American Express Cobalt Card
10.0% back
American Express • Amex

[See all 3 cards ▼]
```

---

## Example 3: Filling Up at Shell

**User visits:** `https://www.shell.ca/en_ca/motorists.html`

**Detection:**
- Domain extracted: `shell.ca`
- Merchant: Shell
- Category: `gas`

**User's wallet:**
- BMO eclipse Visa Infinite
- American Express Cobalt Card
- Tangerine World Mastercard

**Ranking:**
1. **BMO eclipse Visa Infinite** — 5.0% back (5x BMO Rewards @ 1¢/pt)
2. Tangerine World Mastercard — 2.0% back (gas as selected category)
3. American Express Cobalt Card — 4.0% back (2x MR points)

**Popup shows:**
```
💳 Rewardly

Shell
Best card: BMO eclipse Visa Infinite
5.0% back
BMO • Visa

[See all 3 cards ▼]
```

---

## Example 4: Shopping on Amazon.ca

**User visits:** `https://www.amazon.ca/dp/B08N5WRWNW`

**Detection:**
- Domain extracted: `amazon.ca`
- Merchant: Amazon.ca
- Category: `general`

**User's wallet:**
- Rogers World Elite Mastercard
- Simplii Financial Cash Back Visa
- American Express Cobalt Card

**Ranking:**
1. **Rogers World Elite Mastercard** — 3.0% back (3% on foreign currency USD)
2. Simplii Financial Cash Back Visa — 1.5% back (4% first year promo)
3. American Express Cobalt Card — 2.0% back (1x MR points)

**Popup shows:**
```
💳 Rewardly

Amazon.ca
Best card: Rogers World Elite Mastercard
3.0% back
Rogers Bank • Mastercard

[See all 3 cards ▼]
```

---

## Example 5: Streaming — Netflix Subscription

**User visits:** `https://www.netflix.com/ca/`

**Detection:**
- Domain extracted: `netflix.com`
- Merchant: Netflix
- Category: `streaming`

**User's wallet:**
- American Express Cobalt Card
- Scotiabank Momentum PLUS Savings Account
- Tangerine World Mastercard

**Ranking:**
1. **American Express Cobalt Card** — 6.0% back (3x MR points @ 2¢/pt)
2. Tangerine World Mastercard — 2.0% back (entertainment as selected category)
3. Scotiabank Momentum PLUS — 0.5% back (general)

**Popup shows:**
```
💳 Rewardly

Netflix
Best card: American Express Cobalt Card
6.0% back
American Express • Amex

[See all 3 cards ▼]
```

---

## Example 6: Pharmacy — Shoppers Drug Mart

**User visits:** `https://www.shoppersdrugmart.ca/en/health-and-pharmacy`

**Detection:**
- Domain extracted: `shoppersdrugmart.ca`
- Merchant: Shoppers Drug Mart
- Category: `drugstore`

**User's wallet:**
- PC Financial Mastercard
- Tangerine World Mastercard
- American Express Cobalt Card

**Ranking:**
1. **PC Financial Mastercard** — 3.0% back (30 PC Optimum points/$ @ 0.1¢/pt)
2. Tangerine World Mastercard — 2.0% back (drugstore as selected category)
3. American Express Cobalt Card — 2.0% back (1x MR points)

**Popup shows:**
```
💳 Rewardly

Shoppers Drug Mart
Best card: PC Financial Mastercard
3.0% back
PC Financial • Mastercard

[See all 3 cards ▼]
```

---

## Example 7: Booking Travel — Air Canada

**User visits:** `https://www.aircanada.com/ca/en/aco/home/book.html`

**Detection:**
- Domain extracted: `aircanada.com`
- Merchant: Air Canada
- Category: `travel`

**User's wallet:**
- TD Aeroplan Visa Infinite Privilege
- American Express Cobalt Card
- CIBC Aventura Visa Infinite

**Ranking:**
1. **TD Aeroplan Visa Infinite Privilege** — 9.0% back (1.5x base + bonus @ 2¢/pt)
2. American Express Cobalt Card — 4.0% back (2x MR points)
3. CIBC Aventura Visa Infinite — 3.0% back (1.5x Aventura @ 2¢/pt)

**Popup shows:**
```
💳 Rewardly

Air Canada
Best card: TD Aeroplan Visa Infinite Privilege
9.0% back
TD • Visa

[See all 3 cards ▼]
```

---

## Example 8: Telecom Bill — Rogers

**User visits:** `https://www.rogers.com/my-account`

**Detection:**
- Domain extracted: `rogers.com`
- Merchant: Rogers
- Category: `recurring` (subcategory: telecom)

**User's wallet:**
- Tangerine World Mastercard
- Simplii Financial Cash Back Visa
- American Express Cobalt Card

**Ranking:**
1. **Tangerine World Mastercard** — 2.0% back (recurring bills as selected category)
2. Simplii Financial Cash Back Visa — 1.5% back (4% first year promo)
3. American Express Cobalt Card — 2.0% back (1x MR points)

**Popup shows:**
```
💳 Rewardly

Rogers
Best card: Tangerine World Mastercard
2.0% back
Tangerine • Mastercard

[See all 3 cards ▼]
```

---

## Example 9: Unknown Merchant — Graceful Fallback

**User visits:** `https://www.smallboutique123.ca/shop`

**Detection:**
- Domain extracted: `smallboutique123.ca`
- Merchant: Not in database
- **Fallback:** Category = `general`

**User's wallet:**
- Rogers World Elite Mastercard
- American Express Cobalt Card
- Simplii Financial Cash Back Visa

**Ranking:**
1. **Rogers World Elite Mastercard** — 1.5% back (general spend)
2. Simplii Financial Cash Back Visa — 1.5% back
3. American Express Cobalt Card — 2.0% back (1x MR points)

**Popup shows:**
```
💳 Rewardly

smallboutique123.ca
Best card: Rogers World Elite Mastercard
1.5% back
Rogers Bank • Mastercard

[See all 3 cards ▼]
```

**Note:** Even for unknown merchants, the extension provides a recommendation using the general spend category. No errors, no blank screens — always helpful.

---

## Subdomain Handling

The extension correctly handles subdomains:

| Full URL | Extracted Domain | Detected Merchant |
|----------|-----------------|-------------------|
| `https://www.loblaws.ca/` | `loblaws.ca` | Loblaws (groceries) |
| `https://shop.loblaws.ca/store/123` | `loblaws.ca` | Loblaws (groceries) |
| `https://loblaws.ca/` | `loblaws.ca` | Loblaws (groceries) |
| `https://www.amazon.ca/dp/B08N5WRWNW` | `amazon.ca` | Amazon.ca (general) |
| `https://smile.amazon.ca/` | `amazon.ca` | Amazon.ca (general) |

This ensures consistent merchant detection regardless of subdomain variations.

---

## Category Coverage

**240 merchants across 10 categories:**

- **Groceries (25):** Loblaws, Metro, Sobeys, No Frills, Walmart, etc.
- **Gas (12):** Shell, Esso, Petro-Canada, Canadian Tire Gas, etc.
- **Dining (46):** Uber Eats, DoorDash, Tim Hortons, McDonald's, etc.
- **Drugstore (7):** Shoppers Drug Mart, Rexall, London Drugs, etc.
- **Travel (30):** Air Canada, WestJet, Expedia, Hotels.com, etc.
- **Transit (7):** Uber, Lyft, TTC, TransLink, etc.
- **Streaming (14):** Netflix, Spotify, Disney+, Apple TV+, etc.
- **Entertainment (8):** Cineplex, Ticketmaster, Indigo, etc.
- **Recurring (16):** Bell, Rogers, Telus, Fido, etc.
- **General (75):** Amazon, Best Buy, IKEA, Canadian Tire, etc.

---

**Built for Canadian credit card users. 240 merchants. 47 cards. Real recommendations.**
