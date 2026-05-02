// Rewardly Extension — Shared Logic
// Common functions used across popup, content script, and background

/**
 * Calculate the best card for a given merchant category
 * @param {Array} userCards - Array of user's card IDs
 * @param {Array} allCards - Full card database
 * @param {String} category - Merchant category (groceries, gas, dining, etc.)
 * @returns {Object|null} Best card object with effective cashback rate
 */
export function getBestCardForCategory(userCards, allCards, category) {
  if (!userCards || userCards.length === 0) return null;

  let bestCard = null;
  let highestRate = 0;

  userCards.forEach(cardId => {
    const card = allCards.find(c => c.id === cardId);
    if (!card || !card.categories) return;

    const categoryData = card.categories[category] || card.categories.general;
    if (!categoryData) return;

    if (categoryData.effectiveCashback > highestRate) {
      highestRate = categoryData.effectiveCashback;
      bestCard = {
        ...card,
        recommendedCategory: category,
        effectiveRate: categoryData.effectiveCashback
      };
    }
  });

  return bestCard;
}

/**
 * Get all cards sorted by effectiveness for a category
 * @param {Array} userCards - Array of user's card IDs
 * @param {Array} allCards - Full card database
 * @param {String} category - Merchant category
 * @returns {Array} Sorted array of cards with rates
 */
export function getRankedCardsForCategory(userCards, allCards, category) {
  if (!userCards || userCards.length === 0) return [];

  const rankedCards = [];

  userCards.forEach(cardId => {
    const card = allCards.find(c => c.id === cardId);
    if (!card || !card.categories) return;

    const categoryData = card.categories[category] || card.categories.general;
    if (!categoryData) return;

    rankedCards.push({
      ...card,
      effectiveRate: categoryData.effectiveCashback,
      categoryName: category
    });
  });

  return rankedCards.sort((a, b) => b.effectiveRate - a.effectiveRate);
}

/**
 * Format cashback/points rate for display
 * @param {Number} rate - Effective cashback rate (0.05 = 5%)
 * @returns {String} Formatted string "5.0%"
 */
export function formatRate(rate) {
  return `${(rate * 100).toFixed(1)}%`;
}

/**
 * Calculate annual value from a card
 * @param {Object} card - Card object
 * @param {Object} spending - User's annual spending by category
 * @returns {Number} Net annual value (rewards - fee)
 */
export function calculateAnnualValue(card, spending) {
  if (!card || !card.categories) return 0;

  let totalRewards = 0;

  for (const [category, amount] of Object.entries(spending)) {
    const categoryData = card.categories[category] || card.categories.general;
    if (categoryData) {
      totalRewards += amount * categoryData.effectiveCashback;
    }
  }

  return totalRewards - card.annualFee;
}

/**
 * Validate card data structure
 * @param {Object} card - Card object
 * @returns {Boolean} True if valid
 */
export function validateCard(card) {
  const requiredFields = ['id', 'name', 'issuer', 'annualFee', 'categories', 'rewardsType', 'network'];
  
  for (const field of requiredFields) {
    if (!(field in card)) {
      console.error(`Card missing required field: ${field}`, card);
      return false;
    }
  }

  // Validate categories
  if (!card.categories || typeof card.categories !== 'object') {
    console.error('Card has invalid categories', card);
    return false;
  }

  // Check at least one category exists
  if (Object.keys(card.categories).length === 0) {
    console.error('Card has no categories', card);
    return false;
  }

  // Validate each category
  for (const [catName, catData] of Object.entries(card.categories)) {
    if (!catData.effectiveCashback || catData.effectiveCashback < 0 || catData.effectiveCashback > 0.30) {
      console.error(`Card has invalid effectiveCashback for ${catName}`, card);
      return false;
    }
  }

  return true;
}

/**
 * Get category icon emoji
 * @param {String} category - Category name
 * @returns {String} Emoji icon
 */
export function getCategoryIcon(category) {
  const icons = {
    groceries: '🛒',
    gas: '⛽',
    dining: '🍽️',
    drugstore: '💊',
    travel: '✈️',
    transit: '🚇',
    streaming: '📺',
    entertainment: '🎬',
    recurring: '🔄',
    general: '💳'
  };
  return icons[category] || '💳';
}
