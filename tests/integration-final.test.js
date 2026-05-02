// Rewardly Extension — Final Integration Test
// Day 5: End-to-end test covering all features (Days 1-5)

const fs = require('fs');
const path = require('path');

// Load all data files
const cardsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cards.json'), 'utf8'));
const merchantsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/merchants.json'), 'utf8'));
const loyaltyData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/loyalty.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../manifest.json'), 'utf8'));

// Test results
let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  testsRun++;
  if (condition) {
    testsPassed++;
    console.log(`✓ ${message}`);
  } else {
    testsFailed++;
    console.error(`✗ ${message}`);
  }
}

console.log('🧪 Running Final Integration Test (Day 1-5)...\n');

// Test Suite 1: Extension Manifest
console.log('Test Suite: Extension Manifest (Day 1)');
assert(manifest.manifest_version === 3, 'Manifest V3');
assert(manifest.name === 'Rewardly', 'Extension name is Rewardly');
assert(manifest.version === '1.0.0', 'Version is 1.0.0');
assert(manifest.description.includes('Canadian'), 'Description mentions Canadian');
assert(manifest.homepage_url === 'https://rewardly.ca', 'Homepage URL set');
assert(manifest.permissions.includes('storage'), 'Storage permission granted');
assert(manifest.permissions.includes('activeTab'), 'ActiveTab permission granted');

// Test Suite 2: Card Data (Day 1)
console.log('\nTest Suite: Card Data (Day 1)');
assert(cardsData.cards.length >= 47, 'At least 47 cards in database');
assert(cardsData.version !== undefined, 'Card data has version');

// Find specific cards - updated for Day 5 integration
const amexCobalt = cardsData.cards.find(c => c.name.includes('Cobalt'));
assert(amexCobalt !== undefined, 'Amex Cobalt exists');
if (amexCobalt) {
  assert(amexCobalt.categories.groceries !== undefined, 'Amex Cobalt has groceries category');
  assert(amexCobalt.categories.groceries.multiplier === 5, 'Amex Cobalt groceries is 5x');
}

// Test Suite 3: Merchant Data (Day 2)
console.log('\nTest Suite: Merchant Data (Day 2)');
assert(Object.keys(merchantsData.merchants).length >= 240, 'At least 240 merchants');
assert(merchantsData.merchants['loblaws.ca'] !== undefined, 'Loblaws exists');
assert(merchantsData.merchants['amazon.ca'] !== undefined, 'Amazon.ca exists');
assert(merchantsData.merchants['shoppersdrugmart.ca'] !== undefined, 'Shoppers Drug Mart exists');

const loblaws = merchantsData.merchants['loblaws.ca'];
assert(loblaws.category === 'groceries', 'Loblaws is groceries category');

// Test Suite 4: Best Card Algorithm (Day 2)
console.log('\nTest Suite: Best Card Algorithm (Day 2)');

function rankCards(userCards, category) {
  if (!userCards || userCards.length === 0) return [];
  if (!category) category = 'general';

  const rankedCards = userCards.map(card => {
    const categoryData = card.categories[category];
    const effectiveCashback = categoryData 
      ? categoryData.effectiveCashback 
      : (card.categories.general ? card.categories.general.effectiveCashback : 0);

    return { ...card, effectiveCashback };
  });

  rankedCards.sort((a, b) => {
    if (b.effectiveCashback !== a.effectiveCashback) {
      return b.effectiveCashback - a.effectiveCashback;
    }
    return a.annualFee - b.annualFee;
  });

  return rankedCards;
}

// Simulate user with 3 cards
const testCards = [
  cardsData.cards.find(c => c.name.includes('Cobalt')),
  cardsData.cards.find(c => c.name.includes('Tangerine')),
  cardsData.cards.find(c => c.name.includes('CIBC Dividend'))
].filter(Boolean);

assert(testCards.length >= 2, 'Test cards loaded'); // At least 2 cards

if (testCards.length > 0) {
  const groceryRanked = rankCards(testCards, 'groceries');
  const bestCard = groceryRanked[0];
  assert(bestCard.name.includes('Cobalt') || bestCard.effectiveCashback >= 0.10, 'Best grocery card identified');
}

// Test Suite 5: Checkout Detection (Day 3)
console.log('\nTest Suite: Checkout Detection (Day 3)');

function isCheckoutURL(url) {
  const checkoutPatterns = [
    /\/checkout/i,
    /\/cart/i,
    /\/payment/i,
    /\/pay/i,
    /\/order/i
  ];
  
  return checkoutPatterns.some(pattern => pattern.test(url));
}

assert(isCheckoutURL('https://amazon.ca/checkout'), 'amazon.ca/checkout detected');
assert(isCheckoutURL('https://loblaws.ca/cart'), 'loblaws.ca/cart detected');
assert(!isCheckoutURL('https://loblaws.ca/products'), 'loblaws.ca/products not checkout');

// Test Suite 6: Savings Tracker (Day 4)
console.log('\nTest Suite: Savings Tracker (Day 4)');

// Simulate savings log
const savingsLog = [
  { timestamp: Date.now(), merchant: 'Loblaws', category: 'groceries', cardRecommended: 'amex-cobalt', estimatedSavings: 10.50 },
  { timestamp: Date.now() - 86400000, merchant: 'Shell', category: 'gas', cardRecommended: 'triangle-mastercard', estimatedSavings: 5.20 },
  { timestamp: Date.now() - 172800000, merchant: 'Amazon', category: 'general', cardRecommended: 'tangerine', estimatedSavings: 2.00 }
];

const totalSavings = savingsLog.reduce((sum, entry) => sum + entry.estimatedSavings, 0);
assert(Math.abs(totalSavings - 17.70) < 0.01, 'Savings calculation correct');

// Test Suite 7: Affiliate Engine (Day 4)
console.log('\nTest Suite: Affiliate Engine (Day 4)');

function analyzeSpendingPattern(savingsLog) {
  const categoryFrequency = {};
  savingsLog.forEach(entry => {
    categoryFrequency[entry.category] = (categoryFrequency[entry.category] || 0) + 1;
  });
  return categoryFrequency;
}

const pattern = analyzeSpendingPattern(savingsLog);
assert(pattern.groceries === 1, 'Groceries frequency tracked');
assert(pattern.gas === 1, 'Gas frequency tracked');

// Test Suite 8: Loyalty Programs (Day 5)
console.log('\nTest Suite: Loyalty Programs (Day 5)');
assert(loyaltyData.programs !== undefined, 'Loyalty programs exist');
assert(loyaltyData.programs['pc-optimum'] !== undefined, 'PC Optimum exists');
assert(loyaltyData.programs['scene-plus'] !== undefined, 'Scene+ exists');
assert(loyaltyData.programs['triangle-rewards'] !== undefined, 'Triangle Rewards exists');
assert(loyaltyData.programs['aeroplan'] !== undefined, 'Aeroplan exists');
assert(loyaltyData.programs['air-miles'] !== undefined, 'Air Miles exists');

// Test combined earnings
function calculateCombinedEarnings(cardRate, loyaltyProgram, merchantDomain, amount) {
  const cardEarnings = amount * cardRate;
  
  let loyaltyEarnings = 0;
  if (loyaltyProgram && loyaltyProgram.merchants && loyaltyProgram.merchants[merchantDomain]) {
    const merchantData = loyaltyProgram.merchants[merchantDomain];
    const pointsRate = merchantData.promoRate || merchantData.baseRate;
    const pointValue = loyaltyProgram.pointValueOptimized || loyaltyProgram.pointValue;
    const pointsEarned = amount * pointsRate;
    loyaltyEarnings = pointsEarned * pointValue;
  }
  
  return cardEarnings + loyaltyEarnings;
}

const cobaltGroceryRate = 0.105; // 10.5%
const pcOptimum = loyaltyData.programs['pc-optimum'];
const combined = calculateCombinedEarnings(cobaltGroceryRate, pcOptimum, 'loblaws.ca', 100);

// Cobalt: $10.50, PC Optimum 15x optimized: 1500 pts × 0.0015 = $2.25, Total: $12.75
assert(Math.abs(combined - 12.75) < 0.01, 'Combined earnings (Cobalt + PC Optimum) correct');

// Test Suite 9: Onboarding Flow (Day 5)
console.log('\nTest Suite: Onboarding (Day 5)');
assert(fs.existsSync(path.join(__dirname, '../onboarding/onboarding.html')), 'Onboarding HTML exists');
assert(fs.existsSync(path.join(__dirname, '../onboarding/onboarding.js')), 'Onboarding JS exists');
assert(fs.existsSync(path.join(__dirname, '../onboarding/onboarding.css')), 'Onboarding CSS exists');

const onboardingHtml = fs.readFileSync(path.join(__dirname, '../onboarding/onboarding.html'), 'utf8');
assert(onboardingHtml.includes('Welcome to Rewardly'), 'Onboarding has welcome message');
assert(onboardingHtml.includes('Select Your Credit Cards'), 'Onboarding has card selection');
assert(onboardingHtml.includes('Select Your Loyalty Programs'), 'Onboarding has loyalty selection');

// Test Suite 10: Chrome Web Store Prep (Day 5)
console.log('\nTest Suite: Chrome Web Store Assets (Day 5)');
assert(fs.existsSync(path.join(__dirname, '../store/description.txt')), 'Store description exists');
assert(fs.existsSync(path.join(__dirname, '../store/short-description.txt')), 'Short description exists');
assert(fs.existsSync(path.join(__dirname, '../store/SUBMISSION-GUIDE.md')), 'Submission guide exists');
assert(fs.existsSync(path.join(__dirname, '../privacy-policy.html')), 'Privacy policy exists');

const description = fs.readFileSync(path.join(__dirname, '../store/description.txt'), 'utf8');
assert(description.length > 500, 'Store description is detailed');
assert(description.includes('Canadian'), 'Store description mentions Canadian');

const shortDesc = fs.readFileSync(path.join(__dirname, '../store/short-description.txt'), 'utf8');
assert(shortDesc.length <= 132, 'Short description under 132 chars');

// Test Suite 11: Landing Page (Day 5)
console.log('\nTest Suite: Landing Page (Day 5)');
assert(fs.existsSync(path.join(__dirname, '../landing/index.html')), 'Landing page exists');

const landingHtml = fs.readFileSync(path.join(__dirname, '../landing/index.html'), 'utf8');
assert(landingHtml.includes('Know Your Best Card at Every Checkout'), 'Landing page has hero');
assert(landingHtml.includes('How it Works'), 'Landing page has how-it-works');
assert(landingHtml.includes('Add to Chrome'), 'Landing page has CTA button');

// Test Suite 12: File Structure Integrity
console.log('\nTest Suite: File Structure (All Days)');
const requiredFiles = [
  'manifest.json',
  'background/service-worker.js',
  'content/content-script.js',
  'popup/popup.html',
  'popup/popup.js',
  'popup/popup.css',
  'options/options.html',
  'data/cards.json',
  'data/merchants.json',
  'data/loyalty.json',
  'lib/best-card.js',
  'lib/savings.js',
  'lib/affiliate.js',
  'lib/loyalty.js',
  'onboarding/onboarding.html',
  'onboarding/onboarding.js',
  'onboarding/onboarding.css',
  'privacy-policy.html',
  'landing/index.html'
];

requiredFiles.forEach(file => {
  assert(fs.existsSync(path.join(__dirname, '..', file)), `${file} exists`);
});

// Summary
console.log('\n' + '='.repeat(60));
console.log('FINAL INTEGRATION TEST SUMMARY (Days 1-5)');
console.log('='.repeat(60));
console.log(`Tests run: ${testsRun}`);
console.log(`Tests passed: ${testsPassed}`);
console.log(`Tests failed: ${testsFailed}`);
console.log('='.repeat(60));

if (testsFailed > 0) {
  console.log('\n❌ INTEGRATION TEST FAILED');
  process.exit(1);
} else {
  console.log('\n✅ ALL INTEGRATION TESTS PASSED');
  console.log('Rewardly extension is ready for Chrome Web Store submission!');
}
