// Rewardly Extension — Checkout Detection Tests
// Day 3: Test checkout page detection and popup behavior

const assert = require('assert');

// Mock checkout detector functions (since we can't run browser code directly)
// In real extension, these are in lib/checkout-detector.js

const CHECKOUT_URL_PATTERNS = [
  /\/checkout/i,
  /\/cart/i,
  /\/payment/i,
  /\/pay/i,
  /\/order/i,
  /\/billing/i,
  /\/purchase/i,
  /\/basket/i,
  /\/bag/i,
  /\/confirm/i
];

function isCheckoutURL(url, pathname) {
  return CHECKOUT_URL_PATTERNS.some(pattern => 
    pattern.test(url) || pattern.test(pathname)
  );
}

function extractCartTotal(text) {
  const matches = text.match(/\$?\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
  
  if (matches && matches[1]) {
    const amount = parseFloat(matches[1].replace(/,/g, ''));
    if (amount >= 1 && amount <= 100000) {
      return amount;
    }
  }
  
  return null;
}

// Tests
console.log('Running checkout detection tests...\n');

let passed = 0;
let failed = 0;

// Test 1: Checkout URL patterns
console.log('Test 1: Checkout URL detection');
const checkoutURLs = [
  'https://loblaws.ca/checkout',
  'https://amazon.ca/cart',
  'https://shop.example.com/payment',
  'https://store.ca/pay/confirm',
  'https://example.com/order/review',
  'https://example.com/billing/address',
  'https://example.com/purchase/complete',
  'https://example.com/basket',
  'https://example.com/bag/checkout'
];

checkoutURLs.forEach(url => {
  const pathname = new URL(url).pathname;
  const result = isCheckoutURL(url, pathname);
  if (result) {
    console.log(`  ✓ Detected: ${url}`);
    passed++;
  } else {
    console.log(`  ✗ FAILED: ${url}`);
    failed++;
  }
});

// Test 2: Non-checkout URLs should NOT match
console.log('\nTest 2: Non-checkout URLs should not match');
const normalURLs = [
  'https://loblaws.ca/',
  'https://loblaws.ca/products/apples',
  'https://amazon.ca/dp/B08XYZ',
  'https://example.com/about',
  'https://example.com/contact'
];

normalURLs.forEach(url => {
  const pathname = new URL(url).pathname;
  const result = isCheckoutURL(url, pathname);
  if (!result) {
    console.log(`  ✓ Correctly ignored: ${url}`);
    passed++;
  } else {
    console.log(`  ✗ FAILED (false positive): ${url}`);
    failed++;
  }
});

// Test 3: Cart total extraction
console.log('\nTest 3: Cart total extraction from text');
const cartTotalTests = [
  { text: 'Total: $42.99', expected: 42.99 },
  { text: 'Grand Total $1,234.56', expected: 1234.56 },
  { text: 'Order Total: 99.00', expected: 99.00 },
  { text: 'Subtotal $15.50', expected: 15.50 },
  { text: 'Total: $5', expected: 5.00 },
  { text: 'Total $1,999', expected: 1999.00 },
  { text: 'Some text without price', expected: null },
  { text: 'Total: $0.50', expected: null }, // Too small
  { text: 'Total: $200,000', expected: null } // Too large
];

cartTotalTests.forEach(({ text, expected }) => {
  const result = extractCartTotal(text);
  if (result === expected) {
    console.log(`  ✓ "${text}" → ${result === null ? 'null' : '$' + result}`);
    passed++;
  } else {
    console.log(`  ✗ FAILED: "${text}" → ${result} (expected ${expected})`);
    failed++;
  }
});

// Test 4: Settings persistence structure
console.log('\nTest 4: Settings structure validation');
const validSettings = {
  enabled: true,
  checkoutOnly: false,
  blacklist: ['example.com', 'spam.ca']
};

try {
  assert.strictEqual(typeof validSettings.enabled, 'boolean');
  assert.strictEqual(typeof validSettings.checkoutOnly, 'boolean');
  assert.strictEqual(Array.isArray(validSettings.blacklist), true);
  console.log('  ✓ Settings structure is valid');
  passed++;
} catch (e) {
  console.log('  ✗ FAILED: Settings structure invalid');
  failed++;
}

// Test 5: Blacklist domain matching logic
console.log('\nTest 5: Blacklist domain matching');
const blacklist = ['example.com', 'spam.ca', 'ads.net'];

function isBlacklisted(hostname, blacklist) {
  return blacklist.some(domain => 
    hostname === domain || hostname.endsWith('.' + domain)
  );
}

const blacklistTests = [
  { hostname: 'example.com', shouldMatch: true },
  { hostname: 'shop.example.com', shouldMatch: true },
  { hostname: 'www.spam.ca', shouldMatch: true },
  { hostname: 'safe-site.com', shouldMatch: false },
  { hostname: 'notexample.com', shouldMatch: false }
];

blacklistTests.forEach(({ hostname, shouldMatch }) => {
  const result = isBlacklisted(hostname, blacklist);
  if (result === shouldMatch) {
    console.log(`  ✓ ${hostname} → ${result ? 'blacklisted' : 'allowed'}`);
    passed++;
  } else {
    console.log(`  ✗ FAILED: ${hostname} → ${result} (expected ${shouldMatch})`);
    failed++;
  }
});

// Test 6: Badge abbreviation generation
console.log('\nTest 6: Card abbreviation generation');

function getCardAbbreviation(cardName) {
  if (cardName.includes('Amex') || cardName.includes('American Express')) {
    if (cardName.includes('Cobalt')) return 'AC';
    if (cardName.includes('Gold')) return 'AG';
    if (cardName.includes('Platinum')) return 'AP';
    return 'AX';
  }
  
  const words = cardName.split(' ').filter(w => w.length > 2);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  
  return cardName.substring(0, 2).toUpperCase();
}

const abbreviationTests = [
  { name: 'Amex Cobalt', expected: 'AC' },
  { name: 'American Express Gold', expected: 'AG' },
  { name: 'Amex Platinum', expected: 'AP' },
  { name: 'TD Aeroplan Visa Infinite', expected: 'AV' }, // First two meaningful words: Aeroplan Visa
  { name: 'Scotiabank Gold American Express', expected: 'AG' }, // Amex pattern takes precedence
  { name: 'CIBC Dividend Visa Infinite', expected: 'CD' },
  { name: 'RBC Avion', expected: 'RA' } // RBC (3 chars) filtered, Avion → RA
];

abbreviationTests.forEach(({ name, expected }) => {
  const result = getCardAbbreviation(name);
  if (result === expected) {
    console.log(`  ✓ "${name}" → ${result}`);
    passed++;
  } else {
    console.log(`  ✗ FAILED: "${name}" → ${result} (expected ${expected})`);
    failed++;
  }
});

// Summary
console.log(`\n${'='.repeat(50)}`);
console.log(`Tests passed: ${passed}`);
console.log(`Tests failed: ${failed}`);
console.log(`Total: ${passed + failed}`);
console.log('='.repeat(50));

if (failed > 0) {
  process.exit(1);
}
