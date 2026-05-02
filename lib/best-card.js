// Rewardly Extension — Best Card Ranking

/**
 * Ranks user's cards by effective cashback for a specific category.
 *
 * Supports two card data shapes:
 *   - Supabase format: card.categoryRewards[] array with { category, rewardRate }
 *   - Bundled format:  card.categories{} object with { multiplier, pointValue, effectiveCashback }
 *
 * Returns flat objects (card fields merged with derived fields) so callers can
 * access ranked[0].id, ranked[0].effectiveCashback, etc. directly.
 *
 * @param {Array}  userCards      - Card objects (either format)
 * @param {string} category       - Merchant category (default: 'general')
 * @param {number} purchaseAmount - Estimated purchase in CAD (default: 50)
 * @returns {Array} Ranked cards, highest cashback first
 */
function rankCards(userCards, category, purchaseAmount) {
  if (!userCards || !userCards.length) return [];

  category = category || 'general';
  purchaseAmount = purchaseAmount || 50;

  var results = userCards.map(function(card) {
    var multiplier, effectiveCashback, pointValue;

    // ── Supabase format (categoryRewards array) ──────────────────────────────
    if (card.categoryRewards && Array.isArray(card.categoryRewards)) {
      // Prefer shared supabase.js functions when loaded in extension context
      if (typeof getApplicableMultiplier === 'function') {
        multiplier = getApplicableMultiplier(card, category);
        effectiveCashback = typeof calculateEffectiveCashback === 'function'
          ? calculateEffectiveCashback(card, category)
          : multiplier * ((card.optimalRateCents || card.pointValuation || 1) / 100);
      } else {
        var match = card.categoryRewards.find(function(r) { return r.category === category; });
        multiplier = match ? match.rewardRate : (card.baseRewardRate || 1);
        var valuation = (card.optimalRateCents || card.pointValuation || 1) / 100;
        effectiveCashback = (card.rewardType === 'cashback')
          ? multiplier / 100
          : multiplier * valuation;
      }
      pointValue = (card.optimalRateCents || card.pointValuation || 1) / 100;
    }
    // ── Bundled/legacy format (categories object) ────────────────────────────
    else if (card.categories) {
      var catData = card.categories[category] || card.categories['general'];
      multiplier        = catData ? catData.multiplier        : 1;
      effectiveCashback = catData ? catData.effectiveCashback : 0;
      pointValue        = catData ? catData.pointValue        : 0;
    }
    // ── Absolute fallback ────────────────────────────────────────────────────
    else {
      multiplier = card.baseRewardRate || 1;
      effectiveCashback = 0;
      pointValue = 0;
    }

    // Flat object: all card fields + derived ranking fields
    return Object.assign({}, card, {
      effectiveCashback: effectiveCashback,
      multiplier:        multiplier,
      pointValue:        pointValue
    });
  });

  results.sort(function(a, b) {
    if (b.effectiveCashback !== a.effectiveCashback) return b.effectiveCashback - a.effectiveCashback;
    return (a.annualFee || 0) - (b.annualFee || 0);
  });

  return results;
}

/** Return the single best card for a category, or null if no cards. */
function getBestCard(userCards, category) {
  var ranked = rankCards(userCards, category);
  return ranked.length > 0 ? ranked[0] : null;
}

/** Estimated dollar savings for a purchase. Returns 0 for bad inputs. */
function calculateSavings(card, amount) {
  if (!card || !amount || !card.effectiveCashback) return 0;
  return amount * card.effectiveCashback;
}

/** Format a decimal cashback rate as a display percentage, e.g. 0.10 → "10.0%" */
function formatCashback(decimal) {
  return (decimal * 100).toFixed(1) + '%';
}

/** Format a dollar savings amount, e.g. 4.2 → "$4.20" */
function formatSavings(amount) {
  return '$' + amount.toFixed(2);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rankCards, getBestCard, calculateSavings, formatCashback, formatSavings };
}
