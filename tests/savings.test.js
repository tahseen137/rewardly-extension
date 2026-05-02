// Rewardly Extension — Savings Tracker Tests
// Day 4: Test savings calculation accuracy

const assert = require('assert');
const { 
  logRecommendation, 
  getSavingsLog,
  getStats,
  updateStats,
  getBestDecisionThisMonth,
  getCategoryBreakdown,
  clearSavingsData
} = require('../lib/savings.js');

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

async function runTests() {
  console.log('Starting Savings Tracker tests...\n');
  
  let passed = 0;
  let failed = 0;
  
  // Test 1: Log recommendation events
  console.log('Test 1: Log recommendation events');
  await clearSavingsData();
  
  await logRecommendation({
    merchant: 'Loblaws',
    category: 'groceries',
    cardRecommended: 'amex-cobalt',
    estimatedSavings: 5.25,
    wasCheckout: true
  });
  
  const log1 = await getSavingsLog();
  assert.strictEqual(log1.length, 1, 'Log should have 1 entry');
  assert.strictEqual(log1[0].merchant, 'Loblaws', 'Merchant should be Loblaws');
  assert.strictEqual(log1[0].estimatedSavings, 5.25, 'Savings should be 5.25');
  console.log('✓ Recommendation logged correctly\n');
  passed++;
  
  // Test 2: Calculate stats from multiple events
  console.log('Test 2: Calculate stats from multiple events');
  
  await logRecommendation({
    merchant: 'Petro-Canada',
    category: 'gas',
    cardRecommended: 'td-aeroplan',
    estimatedSavings: 3.50,
    wasCheckout: true
  });
  
  await logRecommendation({
    merchant: 'Uber Eats',
    category: 'dining',
    cardRecommended: 'amex-cobalt',
    estimatedSavings: 4.20,
    wasCheckout: false
  });
  
  await logRecommendation({
    merchant: 'Loblaws',
    category: 'groceries',
    cardRecommended: 'amex-cobalt',
    estimatedSavings: 6.00,
    wasCheckout: true
  });
  
  const stats = await getStats();
  assert.strictEqual(stats.recommendationCount, 4, 'Should have 4 total recommendations');
  assert.strictEqual(stats.allTime.toFixed(2), '18.95', 'All-time savings should be 18.95');
  console.log('✓ Stats calculated correctly\n');
  passed++;
  
  // Test 3: Monthly savings calculation
  console.log('Test 3: Monthly savings calculation');
  
  // All events are within the last month, so monthly should equal all-time
  assert.strictEqual(stats.monthly.toFixed(2), stats.allTime.toFixed(2), 'Monthly should equal all-time for recent events');
  console.log('✓ Monthly savings correct\n');
  passed++;
  
  // Test 4: Category breakdown
  console.log('Test 4: Category breakdown');
  
  const breakdown = await getCategoryBreakdown(30);
  assert.strictEqual(breakdown.length, 3, 'Should have 3 categories');
  
  const groceries = breakdown.find(c => c.category === 'groceries');
  assert.strictEqual(groceries.total.toFixed(2), '11.25', 'Groceries total should be 11.25');
  assert.strictEqual(groceries.count, 2, 'Groceries count should be 2');
  
  console.log('✓ Category breakdown correct\n');
  passed++;
  
  // Test 5: Best decision this month
  console.log('Test 5: Best decision this month');
  
  const bestDecision = await getBestDecisionThisMonth();
  assert.strictEqual(bestDecision.merchant, 'Loblaws', 'Best decision merchant should be Loblaws');
  assert.strictEqual(bestDecision.estimatedSavings, 6.00, 'Best decision savings should be 6.00');
  
  console.log('✓ Best decision identified correctly\n');
  passed++;
  
  // Test 6: Top categories sorted by savings
  console.log('Test 6: Top categories sorted by savings');
  
  assert.strictEqual(breakdown[0].category, 'groceries', 'Top category should be groceries');
  assert.strictEqual(breakdown[1].category, 'dining', 'Second category should be dining');
  assert.strictEqual(breakdown[2].category, 'gas', 'Third category should be gas');
  
  console.log('✓ Categories sorted correctly\n');
  passed++;
  
  // Test 7: Stats update on new event
  console.log('Test 7: Stats update on new event');
  
  await logRecommendation({
    merchant: 'Amazon.ca',
    category: 'general',
    cardRecommended: 'tangerine-cashback',
    estimatedSavings: 2.00,
    wasCheckout: true
  });
  
  const updatedStats = await getStats();
  assert.strictEqual(updatedStats.recommendationCount, 5, 'Should have 5 recommendations');
  assert.strictEqual(updatedStats.allTime.toFixed(2), '20.95', 'All-time should be 20.95');
  
  console.log('✓ Stats updated on new event\n');
  passed++;
  
  // Test 8: Log size limit (max 1000 events)
  console.log('Test 8: Log size limit');
  
  await clearSavingsData();
  
  // Add 1100 events
  for (let i = 0; i < 1100; i++) {
    await logRecommendation({
      merchant: 'Test Merchant',
      category: 'general',
      cardRecommended: 'test-card',
      estimatedSavings: 1.00,
      wasCheckout: false
    });
  }
  
  const finalLog = await getSavingsLog();
  assert.strictEqual(finalLog.length, 1000, 'Log should be capped at 1000 events');
  
  console.log('✓ Log size limit enforced\n');
  passed++;
  
  // Test 9: Zero savings edge case
  console.log('Test 9: Zero savings edge case');
  
  await clearSavingsData();
  
  await logRecommendation({
    merchant: 'Unknown Merchant',
    category: 'general',
    cardRecommended: 'some-card',
    estimatedSavings: 0,
    wasCheckout: false
  });
  
  const zeroStats = await getStats();
  assert.strictEqual(zeroStats.allTime, 0, 'All-time savings should be 0');
  assert.strictEqual(zeroStats.recommendationCount, 1, 'Should still have 1 recommendation');
  
  console.log('✓ Zero savings handled correctly\n');
  passed++;
  
  // Test 10: Old events excluded from monthly stats
  console.log('Test 10: Old events excluded from monthly stats');
  
  await clearSavingsData();
  
  // Add event from 2 months ago (manually set timestamp)
  const twoMonthsAgo = Date.now() - (60 * 24 * 60 * 60 * 1000);
  const SAVINGS_LOG_KEY = 'rewardly_savings_log';
  
  await chrome.storage.local.set({
    [SAVINGS_LOG_KEY]: [{
      timestamp: twoMonthsAgo,
      merchant: 'Old Merchant',
      category: 'groceries',
      cardRecommended: 'old-card',
      estimatedSavings: 100.00,
      wasCheckout: true
    }]
  });
  
  await logRecommendation({
    merchant: 'Recent Merchant',
    category: 'groceries',
    cardRecommended: 'new-card',
    estimatedSavings: 5.00,
    wasCheckout: true
  });
  
  const oldEventStats = await getStats();
  assert.strictEqual(oldEventStats.allTime, 105.00, 'All-time should include old event');
  assert.strictEqual(oldEventStats.monthly, 5.00, 'Monthly should exclude old event');
  
  console.log('✓ Old events excluded from monthly stats\n');
  passed++;
  
  // Summary
  console.log('========================================');
  console.log(`Savings Tracker Tests: ${passed} passed, ${failed} failed`);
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
