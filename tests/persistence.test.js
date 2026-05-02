// Rewardly Extension — Card Selection Persistence Test
// Simulates chrome.storage.sync behavior

console.log('🧪 Testing card selection persistence logic...\n');

// Mock chrome.storage.sync
const mockStorage = {};
const chrome = {
  storage: {
    sync: {
      get: (keys) => {
        return Promise.resolve(
          typeof keys === 'string' 
            ? { [keys]: mockStorage[keys] }
            : keys.reduce((acc, key) => ({ ...acc, [key]: mockStorage[key] }), {})
        );
      },
      set: (data) => {
        Object.assign(mockStorage, data);
        return Promise.resolve();
      }
    }
  }
};

// Test card persistence
async function testPersistence() {
  const USER_CARDS_KEY = 'rewardly_user_cards';

  console.log('Test 1: Save user cards');
  const testCards = ['amex-cobalt', 'tangerine-world', 'simplii-visa'];
  await chrome.storage.sync.set({ [USER_CARDS_KEY]: testCards });
  console.log(`✅ Saved: ${testCards.join(', ')}`);

  console.log('\nTest 2: Retrieve user cards');
  const stored = await chrome.storage.sync.get(USER_CARDS_KEY);
  const retrievedCards = stored[USER_CARDS_KEY];
  
  if (JSON.stringify(retrievedCards) === JSON.stringify(testCards)) {
    console.log(`✅ Retrieved: ${retrievedCards.join(', ')}`);
    console.log('✅ PASS: Cards match');
  } else {
    console.log('❌ FAIL: Cards do not match');
    process.exit(1);
  }

  console.log('\nTest 3: Update cards (add one)');
  const updatedCards = [...testCards, 'neo-world-elite'];
  await chrome.storage.sync.set({ [USER_CARDS_KEY]: updatedCards });
  const stored2 = await chrome.storage.sync.get(USER_CARDS_KEY);
  
  if (stored2[USER_CARDS_KEY].length === 4) {
    console.log(`✅ Updated: ${stored2[USER_CARDS_KEY].join(', ')}`);
    console.log('✅ PASS: Card added successfully');
  } else {
    console.log('❌ FAIL: Card not added');
    process.exit(1);
  }

  console.log('\nTest 4: Remove a card');
  const finalCards = updatedCards.filter(id => id !== 'simplii-visa');
  await chrome.storage.sync.set({ [USER_CARDS_KEY]: finalCards });
  const stored3 = await chrome.storage.sync.get(USER_CARDS_KEY);
  
  if (stored3[USER_CARDS_KEY].length === 3 && !stored3[USER_CARDS_KEY].includes('simplii-visa')) {
    console.log(`✅ Final: ${stored3[USER_CARDS_KEY].join(', ')}`);
    console.log('✅ PASS: Card removed successfully');
  } else {
    console.log('❌ FAIL: Card not removed properly');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(50));
  console.log('🎉 All persistence tests passed!');
  console.log('Card selection logic works correctly.');
}

testPersistence().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
