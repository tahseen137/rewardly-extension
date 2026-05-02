// Rewardly Extension — Affiliate Recommendation Engine
// Day 4: Recommends high-value cards based on user's spending pattern

const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
const AFFILIATE_FREQUENCY_DAYS = 7; // Max 1 recommendation per card per week
const MIN_MONTHLY_SAVINGS_THRESHOLD = 10; // Only recommend if >$10/month savings

/**
 * Analyze user's spending pattern and generate card recommendation
 * @param {Array} savingsLog - User's savings log from lib/savings.js
 * @param {Array} userCards - Cards user currently has
 * @param {Array} allCards - All available cards from database
 * @returns {Object|null} - Recommendation object or null if no good recommendations
 */
async function analyzeAndRecommend(savingsLog, userCards, allCards) {
  // Get spending patterns from last 30 days
  const oneMonthAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const recentActivity = savingsLog.filter(e => e.timestamp >= oneMonthAgo);
  
  if (recentActivity.length === 0) {
    console.log('[Rewardly Affiliate] No recent activity');
    return null;
  }
  
  // Count shopping frequency by category
  const categoryFrequency = {};
  const categorySpending = {};
  
  recentActivity.forEach(event => {
    const cat = event.category;
    categoryFrequency[cat] = (categoryFrequency[cat] || 0) + 1;
    categorySpending[cat] = (categorySpending[cat] || 0) + (event.estimatedSavings || 0);
  });
  
  // Find categories with high frequency but low current savings
  const opportunities = [];
  
  for (const [category, frequency] of Object.entries(categoryFrequency)) {
    if (frequency < 3) continue; // Need at least 3 visits to recommend
    
    // Find best card user currently has for this category
    const userBestCard = getBestCardForCategory(userCards, category);
    const userBestRate = userBestCard ? userBestCard.effectiveCashback : 0;
    
    // Find best available card for this category (that user doesn't have)
    const availableBestCard = getBestCardForCategory(
      allCards.filter(card => !userCards.some(uc => uc.id === card.id)),
      category
    );
    
    if (!availableBestCard) continue;
    
    const improvementRate = availableBestCard.effectiveCashback - userBestRate;
    
    if (improvementRate <= 0) continue; // No improvement
    
    // Estimate monthly savings with new card
    // Assume average purchase of $50 per visit (conservative)
    const avgPurchase = 50;
    const estimatedMonthlySavings = frequency * avgPurchase * improvementRate;
    
    if (estimatedMonthlySavings < MIN_MONTHLY_SAVINGS_THRESHOLD) continue;
    
    opportunities.push({
      category,
      frequency,
      currentCard: userBestCard,
      currentRate: userBestRate,
      recommendedCard: availableBestCard,
      recommendedRate: availableBestCard.effectiveCashback,
      improvement: improvementRate,
      estimatedMonthlySavings,
      multiplier: (availableBestCard.effectiveCashback / (userBestRate || 0.01)).toFixed(1)
    });
  }
  
  if (opportunities.length === 0) {
    console.log('[Rewardly Affiliate] No opportunities found');
    return null;
  }
  
  // Sort by estimated monthly savings (highest first)
  opportunities.sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings);
  
  // Get the best opportunity
  const bestOpportunity = opportunities[0];
  
  // Check frequency cap
  const canShow = await checkFrequencyCap(bestOpportunity.recommendedCard.id);
  
  if (!canShow) {
    console.log('[Rewardly Affiliate] Frequency cap hit for', bestOpportunity.recommendedCard.name);
    return null;
  }
  
  console.log('[Rewardly Affiliate] Recommendation generated:', bestOpportunity);
  
  return bestOpportunity;
}

/**
 * Get best card for a category from a list of cards
 */
function getBestCardForCategory(cards, category) {
  if (!cards || cards.length === 0) return null;
  
  const ranked = cards.map(card => {
    const categoryData = card.categories[category];
    const effectiveCashback = categoryData 
      ? categoryData.effectiveCashback 
      : (card.categories.general ? card.categories.general.effectiveCashback : 0);
    
    return { ...card, effectiveCashback };
  }).sort((a, b) => {
    if (b.effectiveCashback !== a.effectiveCashback) {
      return b.effectiveCashback - a.effectiveCashback;
    }
    return a.annualFee - b.annualFee;
  });
  
  return ranked[0];
}

/**
 * Check if we can show a recommendation for a card (frequency cap)
 * Max 1 per week per card
 */
async function checkFrequencyCap(cardId) {
  const state = await getAffiliateState();
  
  if (!state.lastShown[cardId]) {
    return true; // Never shown before
  }
  
  const lastShownTime = state.lastShown[cardId];
  const daysSinceShown = (Date.now() - lastShownTime) / (1000 * 60 * 60 * 24);
  
  return daysSinceShown >= AFFILIATE_FREQUENCY_DAYS;
}

/**
 * Track that a recommendation was shown
 */
async function trackRecommendationShown(cardId) {
  const state = await getAffiliateState();
  
  state.lastShown[cardId] = Date.now();
  state.shownCount[cardId] = (state.shownCount[cardId] || 0) + 1;
  
  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: state });
  
  console.log('[Rewardly Affiliate] Tracked shown:', cardId);
}

/**
 * Track that a recommendation was dismissed
 */
async function trackRecommendationDismissed(cardId) {
  const state = await getAffiliateState();
  
  state.dismissed[cardId] = Date.now();
  state.dismissedCount[cardId] = (state.dismissedCount[cardId] || 0) + 1;
  
  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: state });
  
  console.log('[Rewardly Affiliate] Tracked dismissed:', cardId);
}

/**
 * Track that a recommendation was clicked
 */
async function trackRecommendationClicked(cardId) {
  const state = await getAffiliateState();
  
  state.clicked[cardId] = Date.now();
  state.clickedCount[cardId] = (state.clickedCount[cardId] || 0) + 1;
  
  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: state });
  
  console.log('[Rewardly Affiliate] Tracked clicked:', cardId);
}

/**
 * Get affiliate state
 */
async function getAffiliateState() {
  const stored = await chrome.storage.local.get(AFFILIATE_STATE_KEY);
  return stored[AFFILIATE_STATE_KEY] || {
    lastShown: {},      // cardId → timestamp
    shownCount: {},     // cardId → count
    dismissed: {},      // cardId → timestamp
    dismissedCount: {}, // cardId → count
    clicked: {},        // cardId → timestamp
    clickedCount: {}    // cardId → count
  };
}

/**
 * Generate affiliate URL for a card
 * Placeholder for now — will be replaced with real affiliate links
 */
function getAffiliateURL(card) {
  const slug = card.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `https://rewardly.ca/cards/${slug}`;
}

/**
 * Clear affiliate state (for testing)
 */
async function clearAffiliateState() {
  await chrome.storage.local.remove(AFFILIATE_STATE_KEY);
  console.log('[Rewardly Affiliate] State cleared');
}

// Export for use in popup and background
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    analyzeAndRecommend,
    checkFrequencyCap,
    trackRecommendationShown,
    trackRecommendationDismissed,
    trackRecommendationClicked,
    getAffiliateState,
    getAffiliateURL,
    clearAffiliateState,
    MIN_MONTHLY_SAVINGS_THRESHOLD,
    AFFILIATE_FREQUENCY_DAYS
  };
}
