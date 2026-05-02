// Rewardly Extension — Card Data Tests
// Validates cards.json structure and data quality

const fs = require('fs');
const path = require('path');

const CARDS_PATH = path.join(__dirname, '..', 'data', 'cards.json');

// Test suite
function runTests() {
  console.log('🧪 Running Rewardly card data tests...\n');

  let passedTests = 0;
  let failedTests = 0;

  // Test 1: File exists and is valid JSON
  console.log('Test 1: cards.json exists and is valid JSON');
  try {
    const data = fs.readFileSync(CARDS_PATH, 'utf8');
    const cardsData = JSON.parse(data);
    console.log('✅ PASS: Valid JSON file');
    passedTests++;

    // Test 2: Has required top-level fields
    console.log('\nTest 2: Has required top-level fields (version, lastUpdated, cards)');
    if (cardsData.version && cardsData.lastUpdated && Array.isArray(cardsData.cards)) {
      console.log('✅ PASS: All top-level fields present');
      passedTests++;
    } else {
      console.log('❌ FAIL: Missing top-level fields');
      failedTests++;
    }

    // Test 3: Has minimum 40 cards
    console.log(`\nTest 3: Has at least 40 Canadian credit cards`);
    if (cardsData.cards.length >= 40) {
      console.log(`✅ PASS: ${cardsData.cards.length} cards present`);
      passedTests++;
    } else {
      console.log(`❌ FAIL: Only ${cardsData.cards.length} cards (need 40+)`);
      failedTests++;
    }

    // Test 4: Validate each card structure
    console.log('\nTest 4: Validate each card has required fields');
    let invalidCards = [];
    const requiredFields = ['id', 'name', 'issuer', 'annualFee', 'categories', 'rewardsType', 'network'];
    
    cardsData.cards.forEach(card => {
      const missingFields = requiredFields.filter(field => !(field in card));
      if (missingFields.length > 0) {
        invalidCards.push({ id: card.id || 'unknown', missingFields });
      }
    });

    if (invalidCards.length === 0) {
      console.log('✅ PASS: All cards have required fields');
      passedTests++;
    } else {
      console.log(`❌ FAIL: ${invalidCards.length} cards missing fields:`);
      invalidCards.forEach(c => console.log(`  - ${c.id}: missing ${c.missingFields.join(', ')}`));
      failedTests++;
    }

    // Test 5: Validate category data structure
    console.log('\nTest 5: Validate categories have proper structure');
    let invalidCategories = [];

    cardsData.cards.forEach(card => {
      if (!card.categories || typeof card.categories !== 'object') {
        invalidCategories.push({ id: card.id, issue: 'no categories object' });
        return;
      }

      for (const [catName, catData] of Object.entries(card.categories)) {
        if (!catData.effectiveCashback && catData.effectiveCashback !== 0) {
          invalidCategories.push({ id: card.id, category: catName, issue: 'missing effectiveCashback' });
        }
      }
    });

    if (invalidCategories.length === 0) {
      console.log('✅ PASS: All categories have valid structure');
      passedTests++;
    } else {
      console.log(`❌ FAIL: ${invalidCategories.length} category issues:`);
      invalidCategories.slice(0, 5).forEach(c => {
        console.log(`  - ${c.id} (${c.category || 'N/A'}): ${c.issue}`);
      });
      failedTests++;
    }

    // Test 6: Validate cashback rates are reasonable
    console.log('\nTest 6: Validate cashback rates are reasonable (0-30%)');
    let unreasonableRates = [];

    cardsData.cards.forEach(card => {
      if (!card.categories) return;

      for (const [catName, catData] of Object.entries(card.categories)) {
        if (catData.effectiveCashback < 0 || catData.effectiveCashback > 0.30) {
          unreasonableRates.push({
            id: card.id,
            category: catName,
            rate: catData.effectiveCashback
          });
        }
      }
    });

    if (unreasonableRates.length === 0) {
      console.log('✅ PASS: All rates are reasonable (0-30%)');
      passedTests++;
    } else {
      console.log(`❌ FAIL: ${unreasonableRates.length} unreasonable rates:`);
      unreasonableRates.slice(0, 5).forEach(r => {
        console.log(`  - ${r.id} (${r.category}): ${(r.rate * 100).toFixed(1)}%`);
      });
      failedTests++;
    }

    // Test 7: Check for duplicate card IDs
    console.log('\nTest 7: Check for duplicate card IDs');
    const seenIds = new Set();
    const duplicates = [];

    cardsData.cards.forEach(card => {
      if (seenIds.has(card.id)) {
        duplicates.push(card.id);
      }
      seenIds.add(card.id);
    });

    if (duplicates.length === 0) {
      console.log('✅ PASS: No duplicate card IDs');
      passedTests++;
    } else {
      console.log(`❌ FAIL: ${duplicates.length} duplicate IDs:`);
      duplicates.forEach(id => console.log(`  - ${id}`));
      failedTests++;
    }

    // Test 8: Verify major issuers are represented
    console.log('\nTest 8: Verify major Canadian issuers are represented');
    const majorIssuers = ['RBC', 'TD', 'CIBC', 'Scotiabank', 'BMO', 'American Express', 'Tangerine', 'Simplii', 'National Bank'];
    const presentIssuers = new Set(cardsData.cards.map(c => c.issuer));
    const missingIssuers = majorIssuers.filter(issuer => !presentIssuers.has(issuer));

    if (missingIssuers.length === 0) {
      console.log('✅ PASS: All major issuers represented');
      passedTests++;
    } else {
      console.log(`❌ FAIL: Missing issuers: ${missingIssuers.join(', ')}`);
      failedTests++;
    }

    // Test Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(50));
    console.log(`✅ Passed: ${passedTests}`);
    console.log(`❌ Failed: ${failedTests}`);
    console.log(`📈 Total: ${passedTests + failedTests}`);
    
    if (failedTests === 0) {
      console.log('\n🎉 All tests passed! Card database is ready.');
      process.exit(0);
    } else {
      console.log('\n⚠️  Some tests failed. Fix issues above.');
      process.exit(1);
    }

  } catch (error) {
    console.log(`❌ FAIL: ${error.message}`);
    failedTests++;
    process.exit(1);
  }
}

// Run tests
runTests();
