// Rewardly Extension — Best Card Ranking
// Delegates to supabase.js which mirrors rewardly.ca's RewardsCalculatorService

/**
 * Ranks user's cards by CAD value for a specific category
 * Uses the same calculation logic as rewardly.ca
 * 
 * @param {Array} userCards - Cards from Supabase (transformed format)
 * @param {string} category - Merchant category
 * @param {number} purchaseAmount - Estimated purchase amount (default $50)
 * @returns {Array} - Ranked cards with cashback info
 */
function rankCards(userCards, category, purchaseAmount) {
  // Use shared ranking logic from supabase.js if available
  if (typeof rankCardsForCategory === 'function') {
    return rankCardsForCategory(userCards, category, purchaseAmount);
  }
  
  // Fallback: use shared functions individually
  purchaseAmount = purchaseAmount || 50;
  
  var results = userCards.map(function(card) {
    var multiplier = (typeof getApplicableMultiplier === 'function') 
      ? getApplicableMultiplier(card, category)
      : getMultiplierFallback(card, category);
    
    var pointsEarned = purchaseAmount * multiplier;
    var cadValue = (typeof pointsToCad === 'function')
      ? pointsToCad(pointsEarned, card)
      : cadValueFallback(pointsEarned, card);
    
    var effectivePct = (typeof calculateEffectiveCashback === 'function')
      ? calculateEffectiveCashback(card, category)
      : (cadValue / purchaseAmount) * 100;
    
    return {
      card: card,
      multiplier: multiplier,
      pointsEarned: pointsEarned,
      cadValue: cadValue,
      effectiveCashback: effectivePct,
      isOptimal: false
    };
  });

  results.sort(function(a, b) {
    if (b.cadValue !== a.cadValue) return b.cadValue - a.cadValue;
    return a.card.annualFee - b.card.annualFee;
  });

  if (results.length > 0) results[0].isOptimal = true;
  return results;
}

// Fallback multiplier lookup (when supabase.js not loaded)
function getMultiplierFallback(card, category) {
  if (card.categoryRewards) {
    var match = card.categoryRewards.find(function(r) { return r.category === category; });
    if (match) return match.rewardRate;
  }
  // Legacy format support (from bundled cards.json)
  if (card.categories && card.categories[category]) {
    return card.categories[category].multiplier;
  }
  return card.baseRewardRate || 1;
}

// Fallback CAD value calculation
function cadValueFallback(points, card) {
  if (card.rewardType === 'cashback') return points / 100;
  var valuation = card.optimalRateCents || card.pointValuation || 1;
  return points * (valuation / 100);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rankCards };
}
