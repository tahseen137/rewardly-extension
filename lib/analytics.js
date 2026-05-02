// Rewardly Extension — Analytics Event Tracking
// Day 4: Local analytics (no external services)

const ANALYTICS_LOG_KEY = 'rewardly_analytics_log';
const MAX_LOG_SIZE = 5000; // Keep last 5000 events

/**
 * Track an analytics event
 * @param {string} eventName - Event name (extension_installed, cards_added, etc.)
 * @param {Object} properties - Additional properties
 */
async function trackEvent(eventName, properties = {}) {
  const log = await getAnalyticsLog();
  
  const event = {
    timestamp: Date.now(),
    event: eventName,
    properties: {
      ...properties,
      url: window?.location?.href || 'unknown',
      userAgent: navigator?.userAgent || 'unknown'
    }
  };
  
  log.push(event);
  
  // Keep only last MAX_LOG_SIZE events
  if (log.length > MAX_LOG_SIZE) {
    log.splice(0, log.length - MAX_LOG_SIZE);
  }
  
  await chrome.storage.local.set({ [ANALYTICS_LOG_KEY]: log });
  
  console.log('[Rewardly Analytics]', eventName, properties);
  
  return event;
}

/**
 * Get full analytics log
 */
async function getAnalyticsLog() {
  const stored = await chrome.storage.local.get(ANALYTICS_LOG_KEY);
  return stored[ANALYTICS_LOG_KEY] || [];
}

/**
 * Get analytics summary
 */
async function getAnalyticsSummary(daysAgo = 30) {
  const log = await getAnalyticsLog();
  const cutoff = Date.now() - (daysAgo * 24 * 60 * 60 * 1000);
  
  const recentEvents = log.filter(e => e.timestamp >= cutoff);
  
  // Count events by type
  const eventCounts = {};
  
  recentEvents.forEach(event => {
    eventCounts[event.event] = (eventCounts[event.event] || 0) + 1;
  });
  
  return {
    totalEvents: recentEvents.length,
    eventCounts,
    periodDays: daysAgo,
    oldestEvent: recentEvents.length > 0 ? recentEvents[0].timestamp : null,
    newestEvent: recentEvents.length > 0 ? recentEvents[recentEvents.length - 1].timestamp : null
  };
}

/**
 * Get events of a specific type
 */
async function getEventsByType(eventName, limit = 100) {
  const log = await getAnalyticsLog();
  return log
    .filter(e => e.event === eventName)
    .slice(-limit)
    .reverse();
}

/**
 * Clear analytics data (for testing)
 */
async function clearAnalytics() {
  await chrome.storage.local.remove(ANALYTICS_LOG_KEY);
  console.log('[Rewardly Analytics] Data cleared');
}

// Predefined event types
const EVENTS = {
  EXTENSION_INSTALLED: 'extension_installed',
  CARDS_ADDED: 'cards_added',
  CARD_REMOVED: 'card_removed',
  RECOMMENDATION_SHOWN: 'recommendation_shown',
  RECOMMENDATION_CLICKED: 'recommendation_clicked',
  RECOMMENDATION_DISMISSED: 'recommendation_dismissed',
  AFFILIATE_SHOWN: 'affiliate_shown',
  AFFILIATE_CLICKED: 'affiliate_clicked',
  AFFILIATE_DISMISSED: 'affiliate_dismissed',
  SETTINGS_CHANGED: 'settings_changed',
  POPUP_OPENED: 'popup_opened',
  ONBOARDING_STARTED: 'onboarding_started',
  ONBOARDING_COMPLETED: 'onboarding_completed'
};

// Export for use throughout extension
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    trackEvent,
    getAnalyticsLog,
    getAnalyticsSummary,
    getEventsByType,
    clearAnalytics,
    EVENTS
  };
}
