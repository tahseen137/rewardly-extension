/**
 * Supabase Data Service for Rewardly Extension
 * 
 * Pulls card data from Supabase and transforms it using the SAME logic
 * as rewardly.ca's CardDataService + RewardsCalculatorService.
 * 
 * Single source of truth: Supabase database.
 * Same calculations: pointsToCad, getApplicableMultiplier — ported from TypeScript.
 */

const SUPABASE_URL = 'https://zdlozhpmqrtvvhdzbmrv.supabase.co';
// ANON KEY — safe to ship in client code. JWT payload: { role: "anon" }.
// Supabase anon keys are intentionally public; access is controlled by Row Level Security
// policies on the database, not by keeping this key secret. It has no write access beyond
// what RLS explicitly permits. A service_role key would require server-side handling.
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkbG96aHBtcXJ0dnZoZHpibXJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxODYwMTEsImV4cCI6MjA4Mzc2MjAxMX0.o7xqSfwRtvxsPoAe7e0kJzb5TXoFyCzDEQqOWkLNkos';

const HEADERS = {
  'apikey': SUPABASE_ANON_KEY,
  'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json'
};

// ============================================================================
// Reward Calculation Logic (ported from RewardsCalculatorService.ts)
// ============================================================================

/**
 * Map reward_currency string to type
 * Mirrors: mapRewardCurrency() in CardDataService.ts
 */
function mapRewardCurrency(currency) {
  if (!currency) return 'points';
  const lower = currency.toLowerCase();
  if (lower.includes('cashback') || lower.includes('cash back') || lower === '%') return 'cashback';
  if (lower.includes('mile')) return 'miles';
  return 'points';
}

/**
 * Get the applicable reward multiplier for a card and category
 * Mirrors: getApplicableMultiplier() in RewardsCalculatorService.ts
 */
function getApplicableMultiplier(card, category) {
  const categoryReward = card.categoryRewards.find(function(r) { return r.category === category; });
  if (categoryReward) return categoryReward.rewardRate;
  return card.baseRewardRate;
}

/**
 * Convert points to CAD value
 * Mirrors: pointsToCad() in RewardsCalculatorService.ts
 */
function pointsToCad(points, card) {
  // For cashback cards, points value is (amount × percentage rate)
  // Divide by 100 to get actual dollars
  if (card.rewardType === 'cashback') {
    return points / 100;
  }
  // For points/miles, use point valuation (cents per point)
  var valuation = card.optimalRateCents || card.pointValuation || 1;
  return points * (valuation / 100);
}

/**
 * Calculate effective cashback % for a card at a given category
 * This is what the extension displays: "10.5% back"
 */
function calculateEffectiveCashback(card, category) {
  var multiplier = getApplicableMultiplier(card, category);
  if (card.rewardType === 'cashback') {
    return multiplier; // Already a percentage
  }
  var valuation = card.optimalRateCents || card.pointValuation || 1;
  return multiplier * (valuation / 100) * 100; // Convert to percentage
}

// ============================================================================
// Data Fetching (mirrors CardDataService.ts Supabase queries)
// ============================================================================

/**
 * Fetch all active cards with category rewards and program details from Supabase.
 * Mirrors: fetchCardsFromSupabase() in CardDataService.ts
 */
async function fetchCardsFromSupabase() {
  try {
    // Fetch active cards
    var cardsResponse = await fetch(
      SUPABASE_URL + '/rest/v1/cards?is_active=eq.true&select=*',
      { headers: HEADERS }
    );
    if (!cardsResponse.ok) throw new Error('Cards fetch failed: ' + cardsResponse.status);
    var cards = await cardsResponse.json();

    // Fetch reward programs separately
    var programsResponse = await fetch(
      SUPABASE_URL + '/rest/v1/reward_programs?select=*',
      { headers: HEADERS }
    );
    var programs = programsResponse.ok ? await programsResponse.json() : [];
    var programMap = {};
    for (var p = 0; p < programs.length; p++) {
      programMap[programs[p].id] = programs[p];
    }

    // Fetch all category rewards
    var rewardsResponse = await fetch(
      SUPABASE_URL + '/rest/v1/category_rewards?select=*',
      { headers: HEADERS }
    );
    if (!rewardsResponse.ok) throw new Error('Rewards fetch failed: ' + rewardsResponse.status);
    var categoryRewards = await rewardsResponse.json();

    // Fetch active signup bonuses
    var signupBonusesResponse = await fetch(
      SUPABASE_URL + '/rest/v1/signup_bonuses?is_active=eq.true&select=*',
      { headers: HEADERS }
    );
    var signupBonuses = signupBonusesResponse.ok ? await signupBonusesResponse.json() : [];

    // Fetch point valuations for optimal rates
    var valuationsResponse = await fetch(
      SUPABASE_URL + '/rest/v1/point_valuations?select=*',
      { headers: HEADERS }
    );
    var valuations = valuationsResponse.ok ? await valuationsResponse.json() : [];

    // Build optimal rate lookup per program (highest value redemption)
    var optimalRates = {};
    for (var i = 0; i < valuations.length; i++) {
      var v = valuations[i];
      if (!optimalRates[v.program_id] || v.cents_per_point > optimalRates[v.program_id]) {
        optimalRates[v.program_id] = v.cents_per_point;
      }
    }

    // Group category rewards by card_id
    var rewardsByCard = {};
    for (var j = 0; j < categoryRewards.length; j++) {
      var r = categoryRewards[j];
      if (!rewardsByCard[r.card_id]) rewardsByCard[r.card_id] = [];
      rewardsByCard[r.card_id].push(r);
    }

    // Map active signup bonus by card_id (first active bonus wins)
    var signupBonusByCard = {};
    for (var k = 0; k < signupBonuses.length; k++) {
      var sb = signupBonuses[k];
      if (!signupBonusByCard[sb.card_id]) {
        signupBonusByCard[sb.card_id] = sb;
      }
    }

    // Transform to extension format (mirrors transformCardWithProgramDetails)
    var extensionCards = cards.map(function(card) {
      var cardRewards = rewardsByCard[card.id] || [];
      var cardSignupBonus = signupBonusByCard[card.id] || null;
      var rewardType = mapRewardCurrency(card.reward_currency);
      
      // Point valuation: use optimal rate from program if available
      // Mirrors: const pointValuation = row.optimal_rate_cents ?? row.point_valuation
      var program = card.reward_program_id ? programMap[card.reward_program_id] : null;
      var optimalRateCents = (program && optimalRates[program.id]) ? optimalRates[program.id] : null;
      var pointValuation = optimalRateCents || card.point_valuation || 1;

      // Build category rewards array (mirrors transformCategoryReward)
      var categoryRewards = cardRewards.map(function(cr) {
        return {
          category: cr.category,
          rewardRate: cr.multiplier,
          description: cr.description || '',
          hasSpendLimit: cr.has_spend_limit || false,
          spendLimit: cr.spend_limit,
          spendLimitPeriod: cr.spend_limit_period
        };
      });

      // BACKWARD COMPATIBILITY: Build legacy `categories` object for onboarding/popup
      // This matches the old cards.json format: { groceries: { multiplier, pointValue, effectiveCashback }, ... }
      var legacyCategories = {};
      cardRewards.forEach(function(cr) {
        var multiplier = cr.multiplier;
        var pointValue = pointValuation / 100; // Convert cents to dollars
        // For cashback: multiplier is already a percentage (e.g., 0.5 = 0.5%), divide by 100 to get decimal
        // For points: multiplier × point value (e.g., 5x × $0.02 = 0.10 = 10%)
        var effectiveCashback = (rewardType === 'cashback') 
          ? multiplier / 100  // Convert 0.5% to 0.005 decimal
          : multiplier * pointValue; // 5x × 0.02 = 0.10 = 10%
        
        legacyCategories[cr.category] = {
          multiplier: multiplier,
          pointValue: pointValue,
          effectiveCashback: effectiveCashback
        };
      });
      
      // Add "general" category (base rate for all other spending)
      var basePointValue = pointValuation / 100;
      // For cashback: base_reward_rate is a percentage (e.g., 0.5 = 0.5%), divide by 100 to get decimal
      // For points: base_reward_rate × point value
      var baseEffectiveCashback = (rewardType === 'cashback')
        ? card.base_reward_rate / 100  // Convert 0.5% to 0.005 decimal
        : card.base_reward_rate * basePointValue;
      
      legacyCategories['general'] = {
        multiplier: card.base_reward_rate || 1,
        pointValue: basePointValue,
        effectiveCashback: baseEffectiveCashback
      };

      return {
        id: card.card_key || card.id,
        name: card.name,
        issuer: card.issuer,
        annualFee: card.annual_fee || 0,
        rewardProgram: card.reward_program || '',
        rewardType: rewardType,
        baseRewardRate: card.base_reward_rate || 1,
        baseRewardUnit: card.base_reward_unit || 'multiplier',
        pointValuation: pointValuation,
        optimalRateCents: optimalRateCents,
        categoryRewards: categoryRewards, // New format (array)
        categories: legacyCategories,     // Legacy format (object) for backward compatibility
        signupBonus: cardSignupBonus ? {
          amount: cardSignupBonus.bonus_amount,
          currency: mapRewardCurrency(cardSignupBonus.bonus_currency),
          spendRequirement: cardSignupBonus.spend_requirement || 0,
          timeframeDays: cardSignupBonus.timeframe_days || 0
        } : null,
        signupSpendRequired: cardSignupBonus ? (cardSignupBonus.spend_requirement || 0) : 0,
        signupTimeframeDays: cardSignupBonus ? (cardSignupBonus.timeframe_days || 0) : 0,
        applyUrl: card.apply_url || '',
        imageUrl: card.image_url || '',
        isActive: card.is_active,
        network: card.network || 'Visa' // Default to Visa if not specified
      };
    });

    return {
      version: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toISOString(),
      source: 'supabase',
      cards: extensionCards
    };
  } catch (error) {
    console.error('[Rewardly] Supabase fetch error:', error);
    throw error;
  }
}

// ============================================================================
// Best Card Ranking (mirrors BestCardRecommendationService.ts)
// ============================================================================

/**
 * Rank user's cards for a given category, sorted by CAD value
 * Mirrors: getAllCardRecommendations() in BestCardRecommendationService.ts
 */
function rankCardsForCategory(userCards, category, purchaseAmount) {
  purchaseAmount = purchaseAmount || 50;
  
  var recommendations = userCards.map(function(card) {
    var multiplier = getApplicableMultiplier(card, category);
    var pointsEarned = purchaseAmount * multiplier;
    var cadValue = pointsToCad(pointsEarned, card);
    var effectivePct = calculateEffectiveCashback(card, category);
    
    return {
      card: card,
      multiplier: multiplier,
      pointsEarned: pointsEarned,
      cadValue: cadValue,
      effectiveCashback: effectivePct,
      isOptimal: false
    };
  });

  // Sort by CAD value (highest first), then by annual fee (lowest first) for ties
  recommendations.sort(function(a, b) {
    if (b.cadValue !== a.cadValue) return b.cadValue - a.cadValue;
    return a.card.annualFee - b.card.annualFee;
  });

  if (recommendations.length > 0) {
    recommendations[0].isOptimal = true;
  }

  return recommendations;
}

// Export for service worker and tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { 
    fetchCardsFromSupabase, 
    rankCardsForCategory, 
    getApplicableMultiplier, 
    pointsToCad, 
    calculateEffectiveCashback,
    mapRewardCurrency,
    SUPABASE_URL 
  };
} else if (typeof self !== 'undefined') {
  self.fetchCardsFromSupabase = fetchCardsFromSupabase;
  self.rankCardsForCategory = rankCardsForCategory;
  self.getApplicableMultiplier = getApplicableMultiplier;
  self.pointsToCad = pointsToCad;
  self.calculateEffectiveCashback = calculateEffectiveCashback;
  self.mapRewardCurrency = mapRewardCurrency;
  self.SUPABASE_URL = SUPABASE_URL;
}
