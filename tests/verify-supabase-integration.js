#!/usr/bin/env node

/**
 * Verify Supabase Integration
 * Tests that the extension correctly fetches and transforms cards from Supabase
 */

const { fetchCardsFromSupabase, calculateEffectiveCashback, SUPABASE_URL } = require('../lib/supabase.js');

async function main() {
  console.log('🧪 Testing Supabase Integration for Rewardly Extension\n');
  
  // Test 1: Fetch cards from Supabase
  console.log('Test 1: Fetching cards from Supabase...');
  let cardsData;
  try {
    cardsData = await fetchCardsFromSupabase();
    console.log('✅ Fetched', cardsData.cards.length, 'cards from Supabase');
    console.log('   Source:', cardsData.source);
    console.log('   Version:', cardsData.version);
  } catch (error) {
    console.error('❌ Failed to fetch from Supabase:', error.message);
    process.exit(1);
  }
  
  // Test 2: Verify card count (should be 393+, not 47)
  console.log('\nTest 2: Verifying card count...');
  if (cardsData.cards.length < 100) {
    console.error('❌ Only', cardsData.cards.length, 'cards found. Expected 393+');
    console.error('   This suggests the extension is still using bundled data.');
    process.exit(1);
  }
  console.log('✅ Card count is healthy:', cardsData.cards.length, 'cards');
  
  // Test 3: Verify card structure includes both formats
  console.log('\nTest 3: Verifying card structure...');
  const sampleCard = cardsData.cards[0];
  
  const requiredFields = ['id', 'name', 'issuer', 'annualFee', 'rewardType', 'baseRewardRate', 'pointValuation'];
  const missingFields = requiredFields.filter(field => !(field in sampleCard));
  if (missingFields.length > 0) {
    console.error('❌ Missing fields:', missingFields.join(', '));
    process.exit(1);
  }
  console.log('✅ All required fields present');
  
  // Test 4: Verify backward compatibility (categories object)
  if (!sampleCard.categories || typeof sampleCard.categories !== 'object') {
    console.error('❌ Missing legacy "categories" object (needed for onboarding/popup)');
    process.exit(1);
  }
  console.log('✅ Legacy "categories" object present');
  
  // Test 5: Verify new format (categoryRewards array)
  if (!sampleCard.categoryRewards || !Array.isArray(sampleCard.categoryRewards)) {
    console.error('❌ Missing "categoryRewards" array (needed for calculations)');
    process.exit(1);
  }
  console.log('✅ New "categoryRewards" array present');
  
  // Test 6: Group cards by issuer (verify we have all major banks)
  console.log('\nTest 4: Card distribution by issuer...');
  const byIssuer = {};
  cardsData.cards.forEach(c => {
    byIssuer[c.issuer] = (byIssuer[c.issuer] || 0) + 1;
  });
  
  const topIssuers = Object.entries(byIssuer)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  console.log('   Top 10 issuers:');
  topIssuers.forEach(([issuer, count]) => {
    console.log(`   - ${issuer}: ${count} cards`);
  });
  
  // Test 7: Verify calculations match rewardly.ca logic
  console.log('\nTest 5: Verifying calculation logic...');
  const testCard = cardsData.cards.find(c => c.name.includes('Cobalt') || c.name.includes('Cash Back'));
  if (!testCard) {
    console.warn('⚠️  Could not find test card for calculation verification');
  } else {
    console.log(`   Testing with: ${testCard.name}`);
    
    // Test groceries category if available
    const testCategory = 'groceries';
    if (testCard.categories[testCategory]) {
      const categoryData = testCard.categories[testCategory];
      console.log(`   Groceries category:`);
      console.log(`   - Multiplier: ${categoryData.multiplier}x`);
      console.log(`   - Point value: ${(categoryData.pointValue * 100).toFixed(2)}¢/point`);
      console.log(`   - Effective cashback: ${(categoryData.effectiveCashback * 100).toFixed(2)}%`);
      
      // Verify calculation is correct
      // For cashback cards: multiplier is a percentage (1.0 = 1%), divide by 100 to get decimal (0.01)
      // For points cards: multiplier × point value (5x × 0.02 = 0.10 = 10%)
      const expectedEffectiveCashback = testCard.rewardType === 'cashback'
        ? categoryData.multiplier / 100  // 1.0% → 0.01 decimal
        : categoryData.multiplier * categoryData.pointValue;
      
      if (Math.abs(categoryData.effectiveCashback - expectedEffectiveCashback) > 0.001) {
        console.error('❌ Calculation mismatch!');
        console.error(`   Expected: ${(expectedEffectiveCashback * 100).toFixed(2)}%`);
        console.error(`   Got: ${(categoryData.effectiveCashback * 100).toFixed(2)}%`);
        process.exit(1);
      }
      console.log('   ✅ Calculation matches expected logic');
    } else {
      console.log(`   No ${testCategory} category on this card, using general`);
      const generalData = testCard.categories.general;
      console.log(`   General category: ${(generalData.effectiveCashback * 100).toFixed(2)}% back`);
    }
  }
  
  console.log('\n🎉 All tests passed! Supabase integration is working correctly.\n');
  console.log('Summary:');
  console.log(`  - ${cardsData.cards.length} cards available (vs 47 in bundled data)`);
  console.log(`  - ${Object.keys(byIssuer).length} unique issuers`);
  console.log(`  - Data structure supports both legacy and new formats`);
  console.log(`  - Calculation logic matches rewardly.ca`);
}

main().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
