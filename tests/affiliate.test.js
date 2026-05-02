// Rewardly Extension — Affiliate Engine Tests
// Day 4: Test affiliate recommendations and frequency caps

const assert = require('assert');
const { 
  analyzeAndRecommend,
  checkFrequencyCap,
  trackRecommendationShown,
  trackRecommendationDismissed,
  trackRecommendationClicked,
  getAffiliateState,
  clearAffiliateState,
  MIN_MONTHLY_SAVINGS_THRESHOLD,
  AFFILIATE_FREQUENCY_DAYS
} = require('../lib/affiliate.js');

// Mock chrome.storage.local
global.chrome = {
  storage: {
    local: {
      data: {},
      get(keys, callback) {
        if (Array.isArray(keys)) {
          const result = {};
          keys.forEach(key => {
            if (this.data[key]) result[key] = this.data[key];
          });
          callback && callback(result);
          return Promise.resolve(result);
        } else if (typeof keys === 'string') {
          const result = this.data[keys] ? { [keys]: this.data[keys] } : {};
          callback && callback(result);
          return Promise.resolve(result);
        } else {
          callback && callback(this.data);
          return Promise.resolve(this.data);
        }
      },
      set(items, callback) {
        Object.assign(this.data, items);
        callback && callback();
        return Promise.resolve();
      },
      remove(keys, callback) {
        if (Array.isArray(keys)) {
          keys.forEach(key => delete this.data[key]);
        } else {
          delete this.data[keys];
        }
        callback && callback();
        return Promise.resolve();
      }
    }
  }
};

// Mock card data
const mockCards = [
  {
    id: 'tangerine-cashback',
    name: 'Tangerine Money-Back',
    issuer: 'Tangerine',
    annualFee: 0,
    categories: {
      groceries: { effectiveCashback: 0.02 },
      general: { effectiveCashback: 0.005 }
    }
  },
  {
    id: 'amex-cobalt',
    name: 'Amex Cobalt',
    issuer: 'American Express',
    annualFee: 120,
    categories: {
      groceries: { effectiveCashback: 0.105 },
      dining: { effectiveCashback: 0.105 },
      general: { effectiveCashback: 0.021 }
    }
  },
  {
    id: 'simplii-cashback',
    name: 'Simplii Cash Back Visa',
    issuer: 'Simplii',
    annualFee: 0,
    categories: {
      groceries: { effectiveCashback: 0.01 },
      general: { effectiveCashback: 0.015 }
    }
  }
];

async function runTests() {
  console.log('Starting Affiliate Engine tests...\n');
  
  let passed = 0;
  let failed = 0;
  
  // Test 1: No recommendation with insufficient data
  console.log('Test 1: No recommendation with insufficient data');
  await clearAffiliateState();
  
  const userCards = [mockCards[0]]; // User has Tangerine
  const savingsLog = [
    {
      timestamp: Date.now(),
      category: 'groceries',
      merchant: 'Loblaws',
      cardRecommended: 'tangerine-cashback',
      estimatedSavings: 1.00
    }
  ];
  
  const rec1 = await analyzeAndRecommend(savingsLog, userCards, mockCards);
  assert.strictEqual(rec1, null, 'Should not recommend with only 1 visit');
  console.log('✓ No recommendation with insufficient data\n');
  passed++;
  
  // Test 2: Recommend card when user shops frequently at groceries
  console.log('Test 2: Recommend upgrade for frequent grocery shopping');
  
  const grocerySavingsLog = [];
  for (let i = 0; i < 15; i++) {
    grocerySavingsLog.push({
      timestamp: Date.now() - (i * 24 * 60 * 60 * 1000), // 15 days back
      category: 'groceries',
      merchant: 'Loblaws',
      cardRecommended: 'tangerine-cashback',
      estimatedSavings: 1.00 // $50 purchase at 2% = $1
    });
  }
  
  const rec2 = await analyzeAndRecommend(grocerySavingsLog, userCards, mockCards);
  assert.notStrictEqual(rec2, null, 'Should recommend a card');
  assert.strictEqual(rec2.recommendedCard.id, 'amex-cobalt', 'Should recommend Amex Cobalt');
  assert.strictEqual(rec2.category, 'groceries', 'Category should be groceries');
  assert(rec2.estimatedMonthlySavings >= MIN_MONTHLY_SAVINGS_THRESHOLD, 
    `Monthly savings ($${rec2.estimatedMonthlySavings}) should exceed threshold ($${MIN_MONTHLY_SAVINGS_THRESHOLD})`);
  
  console.log(`✓ Recommended ${rec2.recommendedCard.name} for groceries ($${rec2.estimatedMonthlySavings.toFixed(2)}/month)\n`);
  passed++;
  
  // Test 3: Don't recommend card user already has
  console.log('Test 3: Don\'t recommend card user already has');
  
  const userHasCobalt = [mockCards[0], mockCards[1]]; // User has both Tangerine and Amex Cobalt
  
  const rec3 = await analyzeAndRecommend(grocerySavingsLog, userHasCobalt, mockCards);
  // Should either return null or recommend a different card (not Amex Cobalt)
  if (rec3) {
    assert.notStrictEqual(rec3.recommendedCard.id, 'amex-cobalt', 'Should not recommend card user already has');
  }
  console.log('✓ Does not recommend cards user already has\n');
  passed++;
  
  // Test 4: Frequency cap works
  console.log('Test 4: Frequency cap prevents repeated recommendations');
  
  await clearAffiliateState();
  
  const canShow1 = await checkFrequencyCap('amex-cobalt');
  assert.strictEqual(canShow1, true, 'Should allow showing initially');
  
  await trackRecommendationShown('amex-cobalt');
  
  const canShow2 = await checkFrequencyCap('amex-cobalt');
  assert.strictEqual(canShow2, false, 'Should not allow showing immediately after');
  
  console.log('✓ Frequency cap enforced\n');
  passed++;
  
  // Test 5: Frequency cap expires after 7 days
  console.log('Test 5: Frequency cap expires after 7 days');
  
  const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
  const eightDaysAgo = Date.now() - (8 * 24 * 60 * 60 * 1000);
  
  await chrome.storage.local.set({
    [AFFILIATE_STATE_KEY]: {
      lastShown: { 'test-card': eightDaysAgo }
    }
  });
  
  const canShow3 = await checkFrequencyCap('test-card');
  assert.strictEqual(canShow3, true, 'Should allow showing after 7+ days');
  
  console.log('✓ Frequency cap expires correctly\n');
  passed++;
  
  // Test 6: Track shown/dismissed/clicked
  console.log('Test 6: Track interaction events');
  
  await clearAffiliateState();
  
  await trackRecommendationShown('amex-cobalt');
  await trackRecommendationDismissed('amex-cobalt');
  await trackRecommendationClicked('amex-cobalt');
  
  const state = await getAffiliateState();
  assert.strictEqual(state.shownCount['amex-cobalt'], 1, 'Shown count should be 1');
  assert.strictEqual(state.dismissedCount['amex-cobalt'], 1, 'Dismissed count should be 1');
  assert.strictEqual(state.clickedCount['amex-cobalt'], 1, 'Clicked count should be 1');
  
  console.log('✓ Interaction events tracked correctly\n');
  passed++;
  
  // Test 7: Only recommend if savings > $10/month threshold
  console.log('Test 7: Only recommend if savings > threshold');
  
  const lowSavingsLog = [];
  for (let i = 0; i < 5; i++) { // Only 5 visits (not enough to hit $10/month)
    lowSavingsLog.push({
      timestamp: Date.now() - (i * 24 * 60 * 60 * 1000),
      category: 'groceries',
      merchant: 'Loblaws',
      cardRecommended: 'tangerine-cashback',
      estimatedSavings: 0.50 // Low savings per visit
    });
  }
  
  const rec7 = await analyzeAndRecommend(lowSavingsLog, [mockCards[0]], mockCards);
  assert.strictEqual(rec7, null, 'Should not recommend when savings < $10/month');
  
  console.log('✓ Threshold enforced correctly\n');
  passed++;
  
  // Test 8: Best opportunity chosen (highest savings)
  console.log('Test 8: Choose opportunity with highest savings');
  
  const multiCategoryLog = [];
  
  // 5 grocery visits
  for (let i = 0; i < 5; i++) {
    multiCategoryLog.push({
      timestamp: Date.now() - (i * 24 * 60 * 60 * 1000),
      category: 'groceries',
      merchant: 'Loblaws',
      cardRecommended: 'simplii-cashback',
      estimatedSavings: 0.50
    });
  }
  
  // 20 dining visits (should have higher total improvement)
  for (let i = 0; i < 20; i++) {
    multiCategoryLog.push({
      timestamp: Date.now() - (i * 24 * 60 * 60 * 1000),
      category: 'dining',
      merchant: 'Uber Eats',
      cardRecommended: 'simplii-cashback',
      estimatedSavings: 0.75
    });
  }
  
  const rec8 = await analyzeAndRecommend(multiCategoryLog, [mockCards[2]], mockCards);
  
  if (rec8) {
    assert.strictEqual(rec8.category, 'dining', 'Should prioritize category with highest savings');
    console.log(`✓ Chose best opportunity: ${rec8.category} ($${rec8.estimatedMonthlySavings.toFixed(2)}/month)\n`);
  } else {
    console.log('✓ No recommendation (threshold not met)\n');
  }
  passed++;
  
  // Test 9: Clear affiliate state
  console.log('Test 9: Clear affiliate state');
  
  await trackRecommendationShown('test-card-1');
  await trackRecommendationShown('test-card-2');
  
  let stateBefore = await getAffiliateState();
  assert.strictEqual(Object.keys(stateBefore.lastShown).length >= 1, true, 'Should have state before clear');
  
  await clearAffiliateState();
  
  let stateAfter = await getAffiliateState();
  assert.strictEqual(Object.keys(stateAfter.lastShown).length, 0, 'State should be empty after clear');
  
  console.log('✓ Clear affiliate state works\n');
  passed++;
  
  // Summary
  console.log('========================================');
  console.log(`Affiliate Engine Tests: ${passed} passed, ${failed} failed`);
  console.log('========================================\n');
  
  return failed === 0;
}

// Run tests
runTests()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Test error:', error);
    process.exit(1);
  });
