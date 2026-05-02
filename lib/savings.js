// Rewardly Extension — Savings Tracker
// Day 4: Tracks how much the extension is saving users

const SAVINGS_LOG_KEY = 'rewardly_savings_log';
const SAVINGS_STATS_KEY = 'rewardly_savings_stats';

/**
 * Log a recommendation event
 * @param {Object} event - { merchant, category, cardRecommended, estimatedSavings, wasCheckout, timestamp }
 */
async function logRecommendation(event) {
  const log = await getSavingsLog();
  
  const entry = {
    timestamp: event.timestamp || Date.now(),
    merchant: event.merchant,
    category: event.category,
    cardRecommended: event.cardRecommended,
    estimatedSavings: event.estimatedSavings || 0,
    wasCheckout: event.wasCheckout || false,
    url: event.url || (typeof window !== 'undefined' ? window.location.href : 'unknown')
  };
  
  log.push(entry);
  
  // Keep only last 1000 events (prevent unbounded growth)
  if (log.length > 1000) {
    log.splice(0, log.length - 1000);
  }
  
  await chrome.storage.local.set({ [SAVINGS_LOG_KEY]: log });
  
  // Update running stats
  await updateStats();
  
  console.log('[Rewardly Savings] Logged:', entry);
  
  return entry;
}

/**
 * Get full savings log
 */
async function getSavingsLog() {
  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  return stored[SAVINGS_LOG_KEY] || [];
}

/**
 * Get savings stats
 */
async function getStats() {
  const stored = await chrome.storage.local.get(SAVINGS_STATS_KEY);
  return stored[SAVINGS_STATS_KEY] || {
    daily: 0,
    weekly: 0,
    monthly: 0,
    allTime: 0,
    recommendationCount: 0,
    topCategories: {},
    mostUsedCard: null,
    lastUpdated: null
  };
}

/**
 * Update running stats from log
 */
async function updateStats() {
  const log = await getSavingsLog();
  
  if (log.length === 0) {
    return;
  }
  
  const now = Date.now();
  const oneDayAgo = now - (24 * 60 * 60 * 1000);
  const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);
  
  // Calculate time-based totals
  let daily = 0;
  let weekly = 0;
  let monthly = 0;
  let allTime = 0;
  
  const categoryTotals = {};
  const cardUsageCount = {};
  
  log.forEach(entry => {
    const savings = entry.estimatedSavings || 0;
    
    allTime += savings;
    
    if (entry.timestamp >= oneDayAgo) {
      daily += savings;
    }
    
    if (entry.timestamp >= oneWeekAgo) {
      weekly += savings;
    }
    
    if (entry.timestamp >= oneMonthAgo) {
      monthly += savings;
      
      // Track category totals (monthly only)
      if (!categoryTotals[entry.category]) {
        categoryTotals[entry.category] = 0;
      }
      categoryTotals[entry.category] += savings;
      
      // Track card usage
      const cardId = entry.cardRecommended;
      if (!cardUsageCount[cardId]) {
        cardUsageCount[cardId] = 0;
      }
      cardUsageCount[cardId]++;
    }
  });
  
  // Find most used card
  let mostUsedCard = null;
  let maxCount = 0;
  for (const [cardId, count] of Object.entries(cardUsageCount)) {
    if (count > maxCount) {
      maxCount = count;
      mostUsedCard = cardId;
    }
  }
  
  // Sort categories by savings
  const topCategories = Object.entries(categoryTotals)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  
  const stats = {
    daily,
    weekly,
    monthly,
    allTime,
    recommendationCount: log.length,
    topCategories: topCategories.reduce((acc, item) => {
      acc[item.category] = item.total;
      return acc;
    }, {}),
    mostUsedCard,
    lastUpdated: now
  };
  
  await chrome.storage.local.set({ [SAVINGS_STATS_KEY]: stats });
  
  console.log('[Rewardly Savings] Stats updated:', stats);
  
  return stats;
}

/**
 * Get best decision this month (highest single savings event)
 */
async function getBestDecisionThisMonth() {
  const log = await getSavingsLog();
  const oneMonthAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  
  const recentEvents = log.filter(e => e.timestamp >= oneMonthAgo);
  
  if (recentEvents.length === 0) {
    return null;
  }
  
  // Find event with highest savings
  return recentEvents.reduce((best, current) => {
    return (current.estimatedSavings > best.estimatedSavings) ? current : best;
  }, recentEvents[0]);
}

/**
 * Get category breakdown for a time period
 * @param {number} daysAgo - How many days back to look
 * @returns {Array} - [{ category, total, count }] sorted by total
 */
async function getCategoryBreakdown(daysAgo = 30) {
  const log = await getSavingsLog();
  const cutoff = Date.now() - (daysAgo * 24 * 60 * 60 * 1000);
  
  const categoryData = {};
  
  log.forEach(entry => {
    if (entry.timestamp >= cutoff) {
      if (!categoryData[entry.category]) {
        categoryData[entry.category] = { total: 0, count: 0 };
      }
      categoryData[entry.category].total += entry.estimatedSavings || 0;
      categoryData[entry.category].count++;
    }
  });
  
  return Object.entries(categoryData)
    .map(([category, data]) => ({
      category,
      total: data.total,
      count: data.count
    }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Format savings amount for display
 */
function formatSavings(amount) {
  return `$${amount.toFixed(2)}`;
}

/**
 * Clear all savings data (for testing)
 */
async function clearSavingsData() {
  await chrome.storage.local.remove([SAVINGS_LOG_KEY, SAVINGS_STATS_KEY]);
  console.log('[Rewardly Savings] Data cleared');
}

// Export for use in content script, popup, and background
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    logRecommendation,
    getSavingsLog,
    getStats,
    updateStats,
    getBestDecisionThisMonth,
    getCategoryBreakdown,
    formatSavings,
    clearSavingsData
  };
}
