// Rewardly Extension — Loyalty Program Logic
// Day 5: Calculate combined earnings from credit cards + Canadian loyalty programs

/**
 * Calculate combined earnings from credit card + loyalty program
 * @param {Object} card - Credit card object with effectiveCashback
 * @param {Object} loyaltyProgram - Loyalty program object (from data/loyalty.json)
 * @param {string} merchantDomain - Merchant domain (e.g., "loblaws.ca")
 * @param {number} amount - Purchase amount in dollars
 * @param {boolean} optimized - Use optimized point values (promo rates)
 * @returns {Object} - { cardEarnings, loyaltyEarnings, combinedEarnings, combinedRate }
 */
function calculateCombinedEarnings(card, loyaltyProgram, merchantDomain, amount, optimized = false) {
  // Card earnings
  const cardEarnings = card && card.effectiveCashback ? amount * card.effectiveCashback : 0;
  
  // Loyalty program earnings
  let loyaltyEarnings = 0;
  
  if (loyaltyProgram && loyaltyProgram.merchants && loyaltyProgram.merchants[merchantDomain]) {
    const merchantData = loyaltyProgram.merchants[merchantDomain];
    const pointsRate = optimized ? merchantData.promoRate : merchantData.baseRate;
    const pointValue = optimized ? loyaltyProgram.pointValueOptimized : loyaltyProgram.pointValue;
    
    // Calculate points earned
    const pointsEarned = amount * pointsRate;
    
    // Convert points to cash value
    loyaltyEarnings = pointsEarned * pointValue;
  }
  
  const combinedEarnings = cardEarnings + loyaltyEarnings;
  const combinedRate = amount > 0 ? combinedEarnings / amount : 0;
  
  return {
    cardEarnings,
    loyaltyEarnings,
    combinedEarnings,
    combinedRate,
    cardRate: card ? card.effectiveCashback : 0
  };
}

/**
 * Find which loyalty program(s) work at a merchant
 * @param {Object} loyaltyData - Full loyalty.json object
 * @param {string} merchantDomain - Merchant domain
 * @param {Array} userPrograms - User's selected loyalty program IDs
 * @returns {Array} - Array of matching programs
 */
function findLoyaltyProgramsForMerchant(loyaltyData, merchantDomain, userPrograms) {
  if (!loyaltyData || !loyaltyData.programs || !userPrograms) {
    return [];
  }
  
  const matches = [];
  
  for (const programId of userPrograms) {
    const program = loyaltyData.programs[programId];
    if (!program) continue;
    
    if (program.merchants && program.merchants[merchantDomain]) {
      matches.push({
        id: program.id,
        name: program.name,
        merchantData: program.merchants[merchantDomain],
        pointValue: program.pointValue,
        pointValueOptimized: program.pointValueOptimized
      });
    }
  }
  
  return matches;
}

/**
 * Get best combined earnings across all user's cards + loyalty programs
 * @param {Array} userCards - User's selected cards
 * @param {Array} userLoyaltyPrograms - User's selected loyalty program IDs
 * @param {Object} loyaltyData - Full loyalty.json data
 * @param {string} merchantDomain - Merchant domain
 * @param {number} amount - Purchase amount
 * @returns {Object} - Best combined earnings scenario
 */
function getBestCombinedEarnings(userCards, userLoyaltyPrograms, loyaltyData, merchantDomain, amount = 100) {
  if (!userCards || userCards.length === 0) {
    return null;
  }
  
  // Find applicable loyalty programs
  const applicablePrograms = findLoyaltyProgramsForMerchant(loyaltyData, merchantDomain, userLoyaltyPrograms);
  
  let bestScenario = null;
  let highestCombinedRate = 0;
  
  // Try each card
  for (const card of userCards) {
    if (applicablePrograms.length === 0) {
      // No loyalty programs — card only
      const cardRate = card.effectiveCashback || 0;
      if (cardRate > highestCombinedRate) {
        highestCombinedRate = cardRate;
        bestScenario = {
          card,
          loyaltyProgram: null,
          cardEarnings: amount * cardRate,
          loyaltyEarnings: 0,
          combinedEarnings: amount * cardRate,
          combinedRate: cardRate
        };
      }
    } else {
      // Try each loyalty program with this card
      for (const program of applicablePrograms) {
        const earnings = calculateCombinedEarnings(
          card,
          program,
          merchantDomain,
          amount,
          true // use optimized rates
        );
        
        if (earnings.combinedRate > highestCombinedRate) {
          highestCombinedRate = earnings.combinedRate;
          bestScenario = {
            card,
            loyaltyProgram: program,
            ...earnings
          };
        }
      }
    }
  }
  
  return bestScenario;
}

/**
 * Format combined earnings for display
 * @param {Object} scenario - Best scenario from getBestCombinedEarnings
 * @returns {string} - Human-readable description
 */
function formatCombinedEarnings(scenario) {
  if (!scenario) {
    return null;
  }
  
  if (!scenario.loyaltyProgram) {
    // Card only
    return `${scenario.card.name}: ${(scenario.cardRate * 100).toFixed(1)}% back`;
  }
  
  // Card + Loyalty
  const cardPct = (scenario.cardRate * 100).toFixed(1);
  const combinedPct = (scenario.combinedRate * 100).toFixed(1);
  
  return `${scenario.loyaltyProgram.name} + ${scenario.card.name} = ${combinedPct}% total back`;
}

/**
 * Format loyalty program details for popup
 * @param {Object} program - Loyalty program match
 * @param {number} amount - Purchase amount
 * @returns {string} - Display string
 */
function formatLoyaltyDetails(program, amount = 100) {
  if (!program || !program.merchantData) {
    return '';
  }
  
  const basePoints = amount * program.merchantData.baseRate;
  const promoPoints = amount * program.merchantData.promoRate;
  const baseValue = basePoints * program.pointValue;
  const promoValue = promoPoints * program.pointValueOptimized;
  
  return `${program.name}: ${program.merchantData.baseRate}x base (${basePoints.toFixed(0)} pts = $${baseValue.toFixed(2)}), up to ${program.merchantData.promoRate}x with offers ($${promoValue.toFixed(2)})`;
}

// Export for use in content script and popup
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateCombinedEarnings,
    findLoyaltyProgramsForMerchant,
    getBestCombinedEarnings,
    formatCombinedEarnings,
    formatLoyaltyDetails
  };
}
