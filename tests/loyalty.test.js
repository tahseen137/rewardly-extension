// Rewardly Extension — Loyalty Programs Test
// Day 5: Tests Canadian loyalty program calculations

const fs = require('fs');
const path = require('path');

// Load test data
const loyaltyData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/loyalty.json'), 'utf8'));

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

function assertApprox(actual, expected, tolerance, message) {
  testsRun++;
  if (Math.abs(actual - expected) <= tolerance) {
    testsPassed++;
    console.log(`✓ ${message}`);
  } else {
    testsFailed++;
    console.error(`✗ ${message} (expected ${expected}, got ${actual})`);
  }
}

console.log('🧪 Running Loyalty Programs Tests...\n');

// Test 1: Loyalty data structure
console.log('Test Suite: Loyalty Data Structure');
assert(loyaltyData.programs !== undefined, 'loyalty.json has programs object');
assert(Object.keys(loyaltyData.programs).length >= 5, 'At least 5 loyalty programs defined');

const programIds = ['pc-optimum', 'scene-plus', 'triangle-rewards', 'aeroplan', 'air-miles'];
programIds.forEach(id => {
  assert(loyaltyData.programs[id] !== undefined, `${id} program exists`);
});

// Test 2: PC Optimum
console.log('\nTest Suite: PC Optimum');
const pcOptimum = loyaltyData.programs['pc-optimum'];
assert(pcOptimum.name === 'PC Optimum', 'PC Optimum name correct');
assert(pcOptimum.pointValue === 0.001, 'PC Optimum base point value is 0.1¢');
assert(pcOptimum.pointValueOptimized === 0.0015, 'PC Optimum optimized point value is 0.15¢');
assert(pcOptimum.merchants['loblaws.ca'] !== undefined, 'PC Optimum works at loblaws.ca');
assert(pcOptimum.merchants['shoppersdrugmart.ca'] !== undefined, 'PC Optimum works at Shoppers');

const loblawsMerch = pcOptimum.merchants['loblaws.ca'];
assert(loblawsMerch.baseRate === 10, 'Loblaws base rate is 10 pts/$');
assert(loblawsMerch.promoRate === 15, 'Loblaws promo rate is 15 pts/$');

// Test 3: Scene+
console.log('\nTest Suite: Scene+');
const scenePlus = loyaltyData.programs['scene-plus'];
assert(scenePlus.name === 'Scene+', 'Scene+ name correct');
assert(scenePlus.pointValue === 0.01, 'Scene+ point value is 1¢');
assert(scenePlus.merchants['sobeys.com'] !== undefined, 'Scene+ works at Sobeys');
assert(scenePlus.merchants['cineplex.com'] !== undefined, 'Scene+ works at Cineplex');

// Test 4: Triangle Rewards
console.log('\nTest Suite: Triangle Rewards');
const triangle = loyaltyData.programs['triangle-rewards'];
assert(triangle.name === 'Triangle Rewards', 'Triangle name correct');
assert(triangle.pointValue === 0.004, 'Triangle point value is 0.4¢');
assert(triangle.merchants['canadiantire.ca'] !== undefined, 'Triangle works at Canadian Tire');

// Test 5: Combined Earnings Calculation
console.log('\nTest Suite: Combined Earnings Calculations');

// Example: $100 at Loblaws with PC Optimum
// Base: 10 pts/$ = 1000 pts = $1.00 (at 0.1¢/pt)
// Optimized: 15 pts/$ = 1500 pts = $2.25 (at 0.15¢/pt)
const amount = 100;
const loblawsMerchant = pcOptimum.merchants['loblaws.ca'];
const loblawsBasePoints = amount * loblawsMerchant.baseRate;
const loblawsBaseValue = loblawsBasePoints * pcOptimum.pointValue;
assertApprox(loblawsBaseValue, 1.00, 0.01, '$100 at Loblaws earns $1.00 (base PC Optimum)');

const loblawsPromoPoints = amount * loblawsMerchant.promoRate;
const loblawsPromoValue = loblawsPromoPoints * pcOptimum.pointValueOptimized;
assertApprox(loblawsPromoValue, 2.25, 0.01, '$100 at Loblaws earns $2.25 (optimized PC Optimum)');

// Example: $100 at Sobeys with Scene+
// 5 pts/$ = 500 pts = $5.00 (at 1¢/pt)
const sobeys = scenePlus.merchants['sobeys.com'];
const sobeysPoints = amount * sobeys.baseRate;
const sobeysValue = sobeysPoints * scenePlus.pointValue;
assertApprox(sobeysValue, 5.00, 0.01, '$100 at Sobeys earns $5.00 (Scene+)');

// Example: $100 at Canadian Tire with Triangle
// 10 pts/$ = 1000 pts = $4.00 (at 0.4¢/pt)
const ct = triangle.merchants['canadiantire.ca'];
const ctPoints = amount * ct.baseRate;
const ctValue = ctPoints * triangle.pointValue;
assertApprox(ctValue, 4.00, 0.01, '$100 at Canadian Tire earns $4.00 (Triangle base)');

// Test 6: Merchant Coverage
console.log('\nTest Suite: Merchant Coverage');
const pcMerchants = Object.keys(pcOptimum.merchants);
assert(pcMerchants.length >= 7, 'PC Optimum has at least 7 merchants');

const sceneMerchants = Object.keys(scenePlus.merchants);
assert(sceneMerchants.length >= 6, 'Scene+ has at least 6 merchants');

const triangleMerchants = Object.keys(triangle.merchants);
assert(triangleMerchants.length >= 4, 'Triangle has at least 4 merchants');

// Test 7: Data Integrity
console.log('\nTest Suite: Data Integrity');
for (const [programId, program] of Object.entries(loyaltyData.programs)) {
  assert(program.id === programId, `${programId} has correct ID`);
  assert(program.name && program.name.length > 0, `${programId} has name`);
  assert(program.pointValue > 0, `${programId} has valid point value`);
  assert(program.merchants && typeof program.merchants === 'object', `${programId} has merchants object`);
  
  for (const [domain, merchantData] of Object.entries(program.merchants)) {
    assert(merchantData.baseRate > 0, `${programId} ${domain} has valid base rate`);
    assert(merchantData.description && merchantData.description.length > 0, `${programId} ${domain} has description`);
  }
}

// Summary
console.log('\n' + '='.repeat(50));
console.log(`Tests run: ${testsRun}`);
console.log(`Tests passed: ${testsPassed}`);
console.log(`Tests failed: ${testsFailed}`);
console.log('='.repeat(50));

if (testsFailed > 0) {
  process.exit(1);
}
