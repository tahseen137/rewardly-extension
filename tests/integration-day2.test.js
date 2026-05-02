// Rewardly Extension — Day 2 Integration Tests
// Tests merchant detection + best card algorithm working together

const fs = require('fs');
const path = require('path');

// Load data
const cardsPath = path.join(__dirname, '../data/cards.json');
const merchantsPath = path.join(__dirname, '../data/merchants.json');
const cardsData = JSON.parse(fs.readFileSync(cardsPath, 'utf8'));
const merchantsData = JSON.parse(fs.readFileSync(merchantsPath, 'utf8'));

const bestCardLib = require('../lib/best-card.js');

// Test suite
const tests = [];
let passed = 0;
let failed = 0;

function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runTests() {
  console.log('Running Day 2 Integration Tests...\n');
  
  tests.forEach(({ name, fn }) => {
    try {
      fn();
      console.log(`✓ ${name}`);
      passed++;
    } catch (error) {
      console.error(`✗ ${name}`);
      console.error(`  ${error.message}`);
      failed++;
    }
  });
  
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

// Helper: simulate domain extraction
function extractRootDomain(hostname) {
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  
  const parts = hostname.split('.');
  
  if (parts.length > 2) {
    return parts.slice(-2).join('.');
  }
  
  return hostname;
}

// Helper: simulate merchant detection
function detectMerchant(url) {
  const urlObj = new URL(url);
  const hostname = urlObj.hostname;
  const rootDomain = extractRootDomain(hostname);
  
  // Try exact match
  if (merchantsData.merchants[hostname]) {
    return {
      domain: hostname,
      ...merchantsData.merchants[hostname]
    };
  }
  
  // Try root domain
  if (merchantsData.merchants[rootDomain]) {
    return {
      domain: rootDomain,
      ...merchantsData.merchants[rootDomain]
    };
  }
  
  // Default to general
  return {
    domain: rootDomain,
    name: hostname,
    category: 'general',
    subcategory: null
  };
}

// Helper: get cards by IDs
function getCardsByIds(ids) {
  return ids.map(id => cardsData.cards.find(c => c.id === id)).filter(Boolean);
}

// Tests
test('visiting loblaws.ca detects grocery category', () => {
  const merchant = detectMerchant('https://www.loblaws.ca/food/fruits-vegetables/c/28000');
  
  assert(merchant.category === 'groceries', `Expected groceries, got ${merchant.category}`);
  assert(merchant.name === 'Loblaws', `Expected Loblaws, got ${merchant.name}`);
});

test('visiting amazon.ca detects general category', () => {
  const merchant = detectMerchant('https://www.amazon.ca/dp/B08N5WRWNW');
  
  assert(merchant.category === 'general', `Expected general, got ${merchant.category}`);
  assert(merchant.name === 'Amazon.ca', `Expected Amazon.ca, got ${merchant.name}`);
});

test('subdomain shop.loblaws.ca still detects as Loblaws', () => {
  const merchant = detectMerchant('https://shop.loblaws.ca/store/12345');
  
  assert(merchant.category === 'groceries', 'Should detect as groceries');
  assert(merchant.name === 'Loblaws', 'Should detect as Loblaws');
});

test('unknown merchant defaults to general category', () => {
  const merchant = detectMerchant('https://www.unknownstore123.com/products');
  
  assert(merchant.category === 'general', 'Unknown merchant should default to general');
});

test('full flow: loblaws.ca → suggests Amex Cobalt', () => {
  // User has these cards
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  // Visit Loblaws
  const merchant = detectMerchant('https://www.loblaws.ca/');
  
  // Rank cards for this merchant
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(bestCard.id === 'amex-cobalt', `Expected Amex Cobalt, got ${bestCard.id}`);
  assert(bestCard.effectiveCashback === 0.10, 'Should have 10% cashback on groceries');
});

test('full flow: shell.ca → suggests best gas card', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.shell.ca/en_ca/motorists.html');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(merchant.category === 'gas', 'Should detect as gas station');
  assert(bestCard, 'Should return a best card');
  assert(bestCard.effectiveCashback > 0, 'Best card should have positive cashback');
});

test('full flow: ubereats.com → suggests Amex Cobalt (dining)', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.ubereats.com/ca');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(merchant.category === 'dining', 'Should detect as dining');
  assert(bestCard.id === 'amex-cobalt', 'Amex Cobalt best for dining');
  assert(bestCard.effectiveCashback === 0.10, 'Should have 10% on dining');
});

test('full flow: shoppers drug mart → suggests best drugstore card', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.shoppersdrugmart.ca/en');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(merchant.category === 'drugstore', 'Should detect as drugstore');
  assert(bestCard, 'Should return a best card');
});

test('full flow: aircanada.com → suggests best travel card', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.aircanada.com/ca/en/aco/home.html');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(merchant.category === 'travel', 'Should detect as travel');
  assert(bestCard, 'Should return a best card');
});

test('full flow: netflix.com → suggests best streaming card', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.netflix.com/ca/');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  const bestCard = ranked[0];
  
  assert(merchant.category === 'streaming', 'Should detect as streaming');
  // Amex Cobalt has 3x = 6% on streaming
  assert(bestCard.id === 'amex-cobalt', 'Amex Cobalt best for streaming');
});

test('ranking shows alternatives when user has multiple cards', () => {
  const userCards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const merchant = detectMerchant('https://www.loblaws.ca/');
  
  const ranked = bestCardLib.rankCards(userCards, merchant.category);
  
  assert(ranked.length === 3, 'Should rank all 3 cards');
  
  // All cards should be ranked in descending order
  for (let i = 0; i < ranked.length - 1; i++) {
    assert(
      ranked[i].effectiveCashback >= ranked[i + 1].effectiveCashback,
      'Cards should be sorted by cashback'
    );
  }
});

test('domain extraction handles various URL formats', () => {
  const testCases = [
    { url: 'https://www.loblaws.ca/', expected: 'loblaws.ca' },
    { url: 'https://shop.loblaws.ca/store/123', expected: 'loblaws.ca' },
    { url: 'https://loblaws.ca/', expected: 'loblaws.ca' },
    { url: 'https://www.amazon.ca/dp/B08N5WRWNW', expected: 'amazon.ca' },
    { url: 'https://smile.amazon.ca/', expected: 'amazon.ca' }
  ];
  
  testCases.forEach(({ url, expected }) => {
    const urlObj = new URL(url);
    const extracted = extractRootDomain(urlObj.hostname);
    assert(extracted === expected, `For ${url}, expected ${expected}, got ${extracted}`);
  });
});

test('all major merchants have corresponding cards with data', () => {
  const majorMerchants = [
    { domain: 'loblaws.ca', category: 'groceries' },
    { domain: 'shell.ca', category: 'gas' },
    { domain: 'ubereats.com', category: 'dining' },
    { domain: 'shoppersdrugmart.ca', category: 'drugstore' },
    { domain: 'netflix.com', category: 'streaming' }
  ];
  
  const sampleCards = getCardsByIds(['amex-cobalt', 'tangerine-world']);
  
  majorMerchants.forEach(({ domain, category }) => {
    const merchant = merchantsData.merchants[domain];
    assert(merchant, `Merchant ${domain} should exist`);
    assert(merchant.category === category, `${domain} should be ${category}`);
    
    // Check that cards have data for this category
    sampleCards.forEach(card => {
      const hasCategory = card.categories[category] || card.categories.general;
      assert(hasCategory, `Card ${card.id} should have data for ${category} or general`);
    });
  });
});

// Run all tests
runTests();
