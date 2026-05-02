// Rewardly Extension — Best Card Algorithm Tests
// Day 2: Validate card ranking logic

const fs = require('fs');
const path = require('path');

// Load dependencies
const cardsPath = path.join(__dirname, '../data/cards.json');
const cardsData = JSON.parse(fs.readFileSync(cardsPath, 'utf8'));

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
  console.log('Running Best Card Algorithm Tests...\n');
  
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

// Helper: get cards by IDs
function getCardsByIds(ids) {
  return ids.map(id => cardsData.cards.find(c => c.id === id)).filter(Boolean);
}

// Tests
test('rankCards returns empty array for no cards', () => {
  const result = bestCardLib.rankCards([], 'groceries');
  assert(Array.isArray(result), 'Should return array');
  assert(result.length === 0, 'Should be empty');
});

test('rankCards handles null/undefined cards gracefully', () => {
  const result1 = bestCardLib.rankCards(null, 'groceries');
  const result2 = bestCardLib.rankCards(undefined, 'groceries');
  assert(result1.length === 0, 'Should handle null');
  assert(result2.length === 0, 'Should handle undefined');
});

test('rankCards defaults to "general" category if not specified', () => {
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world']);
  const result = bestCardLib.rankCards(cards);
  assert(result.length > 0, 'Should return ranked cards');
  assert(result[0].effectiveCashback >= 0, 'Should have effectiveCashback');
});

test('Amex Cobalt is best for groceries', () => {
  // Amex Cobalt has 5x on groceries = 10% back
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  const ranked = bestCardLib.rankCards(cards, 'groceries');
  
  assert(ranked.length === 3, 'Should rank all 3 cards');
  assert(ranked[0].id === 'amex-cobalt', `Best for groceries should be Amex Cobalt, got ${ranked[0].id}`);
  assert(ranked[0].effectiveCashback === 0.10, 'Amex Cobalt should have 10% on groceries');
});

test('Amex Cobalt is best for dining', () => {
  // Amex Cobalt has 5x on dining = 10% back
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  const ranked = bestCardLib.rankCards(cards, 'dining');
  
  assert(ranked[0].id === 'amex-cobalt', `Best for dining should be Amex Cobalt, got ${ranked[0].id}`);
  assert(ranked[0].effectiveCashback === 0.10, 'Amex Cobalt should have 10% on dining');
});

test('ties are broken by annual fee (lower fee wins)', () => {
  // Get cards with same cashback rate but different fees
  const cards = getCardsByIds(['tangerine-world', 'simplii-visa']);
  const ranked = bestCardLib.rankCards(cards, 'general');
  
  // Both have similar rates, so lower fee should win
  if (ranked.length >= 2 && ranked[0].effectiveCashback === ranked[1].effectiveCashback) {
    assert(
      ranked[0].annualFee <= ranked[1].annualFee,
      'Lower annual fee should win ties'
    );
  }
});

test('getBestCard returns single best card', () => {
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world']);
  const best = bestCardLib.getBestCard(cards, 'groceries');
  
  assert(best, 'Should return a card');
  assert(best.id === 'amex-cobalt', 'Should be Amex Cobalt');
});

test('getBestCard returns null for no cards', () => {
  const best = bestCardLib.getBestCard([], 'groceries');
  assert(best === null, 'Should return null for empty array');
});

test('calculateSavings works correctly', () => {
  const card = { effectiveCashback: 0.10 }; // 10%
  const savings = bestCardLib.calculateSavings(card, 100);
  assert(savings === 10, `Expected $10 savings, got $${savings}`);
});

test('calculateSavings handles edge cases', () => {
  assert(bestCardLib.calculateSavings(null, 100) === 0, 'Null card should return 0');
  assert(bestCardLib.calculateSavings({}, 100) === 0, 'Card without cashback should return 0');
  assert(bestCardLib.calculateSavings({ effectiveCashback: 0.05 }, 0) === 0, 'Zero amount should return 0');
});

test('formatCashback displays percentage correctly', () => {
  assert(bestCardLib.formatCashback(0.10) === '10.0%', 'Should format 0.10 as 10.0%');
  assert(bestCardLib.formatCashback(0.05) === '5.0%', 'Should format 0.05 as 5.0%');
  assert(bestCardLib.formatCashback(0.025) === '2.5%', 'Should format 0.025 as 2.5%');
});

test('formatSavings displays dollars correctly', () => {
  assert(bestCardLib.formatSavings(10) === '$10.00', 'Should format 10 as $10.00');
  assert(bestCardLib.formatSavings(4.2) === '$4.20', 'Should format 4.2 as $4.20');
  assert(bestCardLib.formatSavings(0.5) === '$0.50', 'Should format 0.5 as $0.50');
});

test('cards without category data fall back to "general"', () => {
  const cards = getCardsByIds(['amex-cobalt']);
  const ranked = bestCardLib.rankCards(cards, 'nonexistent-category');
  
  assert(ranked.length > 0, 'Should still return cards');
  assert(ranked[0].effectiveCashback > 0, 'Should have fallback cashback from general');
});

test('all ranked cards have required fields', () => {
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  const ranked = bestCardLib.rankCards(cards, 'groceries');
  
  ranked.forEach(card => {
    assert(card.id, 'Should have id');
    assert(card.name, 'Should have name');
    assert(card.issuer, 'Should have issuer');
    assert(typeof card.effectiveCashback === 'number', 'Should have effectiveCashback');
    assert(typeof card.multiplier === 'number', 'Should have multiplier');
    assert(typeof card.annualFee === 'number', 'Should have annualFee');
  });
});

test('ranking is consistent for same input', () => {
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  const ranked1 = bestCardLib.rankCards(cards, 'groceries');
  const ranked2 = bestCardLib.rankCards(cards, 'groceries');
  
  assert(ranked1.length === ranked2.length, 'Should have same length');
  
  for (let i = 0; i < ranked1.length; i++) {
    assert(ranked1[i].id === ranked2[i].id, `Rank ${i} should be consistent`);
  }
});

test('all categories have reasonable rankings', () => {
  const categories = ['groceries', 'gas', 'dining', 'drugstore', 'travel', 'transit', 'streaming', 'entertainment', 'recurring', 'general'];
  
  // Get a diverse set of cards
  const cards = getCardsByIds(['amex-cobalt', 'tangerine-world', 'simplii-visa']);
  
  categories.forEach(category => {
    const ranked = bestCardLib.rankCards(cards, category);
    assert(ranked.length > 0, `Should rank cards for ${category}`);
    assert(ranked[0].effectiveCashback >= 0, `Best card for ${category} should have valid cashback`);
  });
});

// Run all tests
runTests();
