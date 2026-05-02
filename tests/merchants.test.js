// Rewardly Extension — Merchants Data Tests
// Day 2: Validate merchant-to-category mapping

const fs = require('fs');
const path = require('path');

// Load merchants data
const merchantsPath = path.join(__dirname, '../data/merchants.json');
const merchantsData = JSON.parse(fs.readFileSync(merchantsPath, 'utf8'));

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
  console.log('Running Merchants Tests...\n');
  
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

// Tests
test('merchants.json exists and is valid JSON', () => {
  assert(merchantsData, 'merchantsData should be loaded');
  assert(merchantsData.version, 'should have version');
  assert(merchantsData.lastUpdated, 'should have lastUpdated');
  assert(merchantsData.merchants, 'should have merchants object');
});

test('has at least 200 merchants', () => {
  const count = Object.keys(merchantsData.merchants).length;
  assert(count >= 200, `Expected at least 200 merchants, got ${count}`);
});

test('all merchants have required fields', () => {
  Object.entries(merchantsData.merchants).forEach(([domain, merchant]) => {
    assert(merchant.name, `${domain} missing name`);
    assert(merchant.category, `${domain} missing category`);
    assert('subcategory' in merchant, `${domain} missing subcategory field`);
  });
});

test('all categories are valid', () => {
  const validCategories = [
    'groceries',
    'gas',
    'dining',
    'drugstore',
    'travel',
    'transit',
    'streaming',
    'entertainment',
    'recurring',
    'general'
  ];
  
  Object.entries(merchantsData.merchants).forEach(([domain, merchant]) => {
    assert(
      validCategories.includes(merchant.category),
      `${domain} has invalid category: ${merchant.category}`
    );
  });
});

test('has key Canadian grocers', () => {
  const keyGrocers = [
    'loblaws.ca',
    'nofrills.ca',
    'metro.ca',
    'sobeys.com',
    'walmart.ca'
  ];
  
  keyGrocers.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key grocer: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'groceries',
      `${domain} should be groceries category`
    );
  });
});

test('has key gas stations', () => {
  const keyGas = [
    'petro-canada.ca',
    'esso.ca',
    'shell.ca'
  ];
  
  keyGas.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key gas station: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'gas',
      `${domain} should be gas category`
    );
  });
});

test('has key dining/delivery platforms', () => {
  const keyDining = [
    'ubereats.com',
    'doordash.com',
    'skipthedishes.com',
    'timhortons.ca'
  ];
  
  keyDining.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key dining: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'dining',
      `${domain} should be dining category`
    );
  });
});

test('has key drugstores', () => {
  const keyDrugstores = [
    'shoppersdrugmart.ca',
    'rexall.ca'
  ];
  
  keyDrugstores.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key drugstore: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'drugstore',
      `${domain} should be drugstore category`
    );
  });
});

test('has key travel sites', () => {
  const keyTravel = [
    'aircanada.com',
    'westjet.com',
    'expedia.ca'
  ];
  
  keyTravel.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key travel: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'travel',
      `${domain} should be travel category`
    );
  });
});

test('has key streaming services', () => {
  const keyStreaming = [
    'netflix.com',
    'spotify.com',
    'disneyplus.com'
  ];
  
  keyStreaming.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key streaming: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'streaming',
      `${domain} should be streaming category`
    );
  });
});

test('has key telecom providers', () => {
  const keyTelecom = [
    'bell.ca',
    'rogers.com',
    'telus.com'
  ];
  
  keyTelecom.forEach(domain => {
    assert(merchantsData.merchants[domain], `Missing key telecom: ${domain}`);
    assert(
      merchantsData.merchants[domain].category === 'recurring',
      `${domain} should be recurring category`
    );
  });
});

test('has both .ca and .com versions for major merchants', () => {
  const majorMerchants = [
    { ca: 'amazon.ca', com: 'amazon.com' },
    { ca: 'walmart.ca', com: 'walmart.com' },
    { ca: 'bestbuy.ca', com: 'bestbuy.com' }
  ];
  
  majorMerchants.forEach(({ ca, com }) => {
    assert(merchantsData.merchants[ca], `Missing ${ca}`);
    assert(merchantsData.merchants[com], `Missing ${com}`);
  });
});

test('category distribution is reasonable', () => {
  const categories = {};
  Object.values(merchantsData.merchants).forEach(m => {
    categories[m.category] = (categories[m.category] || 0) + 1;
  });
  
  // Should have at least 10 merchants per major category
  assert(categories.groceries >= 10, 'Need more groceries merchants');
  assert(categories.gas >= 10, 'Need more gas merchants');
  assert(categories.dining >= 20, 'Need more dining merchants');
  assert(categories.general >= 30, 'Need more general merchants');
  
  console.log('  Category distribution:', categories);
});

// Run all tests
runTests();
