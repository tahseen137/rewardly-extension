// Rewardly Extension — Background Service Worker
// Handles: data sync from Supabase, analytics events, badge updates

try {
  importScripts('/lib/supabase.js');
} catch(e) {
  console.error('[Rewardly] Failed to import supabase.js:', e);
}

const DATA_VERSION_KEY = 'rewardly_data_version';
const CARDS_CACHE_KEY = 'rewardly_cards_cache';
const MERCHANTS_CACHE_KEY = 'rewardly_merchants_cache';
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('Rewardly installed — syncing from Supabase immediately');
    
    // CRITICAL: Sync from Supabase BEFORE opening onboarding
    // This prevents race condition where onboarding loads before cache is populated
    await syncDataFromAPI();
    
    // Track installation
    await trackAnalyticsEvent('extension_installed', {
      version: chrome.runtime.getManifest().version
    });
    
    // Open onboarding AFTER data is synced
    chrome.tabs.create({ url: chrome.runtime.getURL('onboarding/onboarding.html') });
  } else if (details.reason === 'update') {
    console.log('Rewardly updated — checking for new data');
    await checkForDataUpdates();
  }
  
  // Schedule periodic sync (every 24 hours)
  chrome.alarms.create('data-sync', { periodInMinutes: 1440 });
  
  // Schedule savings stats update
  chrome.alarms.create('update-savings-stats', { periodInMinutes: 60 });
});

// Check if cache is stale and resync from Supabase
async function checkForDataUpdates() {
  try {
    const stored = await chrome.storage.local.get('last_sync');
    const lastSync = stored.last_sync || 0;
    const elapsed = Date.now() - lastSync;
    
    if (elapsed > CACHE_DURATION_MS) {
      console.log('Cache stale, resyncing from Supabase...');
      await syncDataFromAPI();
    }
  } catch (error) {
    console.error('Failed to check for data updates:', error);
  }
}

// Sync cards directly from Supabase (single source of truth)
async function syncDataFromAPI() {
  try {
    const cardsData = await fetchCardsFromSupabase();
    
    // Store in local cache
    await chrome.storage.local.set({
      [CARDS_CACHE_KEY]: cardsData,
      [DATA_VERSION_KEY]: cardsData.version || Date.now(),
      last_sync: Date.now()
    });
    
    console.log('Data synced from Supabase:', cardsData.cards.length, 'cards');
  } catch (error) {
    console.error('Failed to sync from Supabase:', error);
    // Fall back to bundled data if Supabase unavailable
    await loadBundledData();
  }
}

// Fall back to bundled data if API unavailable
async function loadBundledData() {
  try {
    const cardsUrl = chrome.runtime.getURL('data/cards.json');
    const response = await fetch(cardsUrl);
    const cardsData = await response.json();
    
    await chrome.storage.local.set({
      [CARDS_CACHE_KEY]: cardsData,
      [DATA_VERSION_KEY]: 'bundled',
      last_sync: Date.now()
    });
    
    console.log('Loaded bundled card data');
  } catch (error) {
    console.error('Failed to load bundled data:', error);
  }
}

// Periodic sync check (every 24 hours)
chrome.alarms.create('data-sync', { periodInMinutes: 1440 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'data-sync') {
    await checkForDataUpdates();
  } else if (alarm.name === 'update-savings-stats') {
    await updateSavingsStats();
  }
});

// Update savings stats from log
async function updateSavingsStats() {
  const SAVINGS_LOG_KEY = 'rewardly_savings_log';
  const SAVINGS_STATS_KEY = 'rewardly_savings_stats';
  
  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  const log = stored[SAVINGS_LOG_KEY] || [];
  
  if (log.length === 0) return;
  
  const now = Date.now();
  const oneDayAgo = now - (24 * 60 * 60 * 1000);
  const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);
  
  let daily = 0, weekly = 0, monthly = 0, allTime = 0;
  const categoryTotals = {};
  const cardUsageCount = {};
  
  log.forEach(entry => {
    const savings = entry.estimatedSavings || 0;
    allTime += savings;
    
    if (entry.timestamp >= oneDayAgo) daily += savings;
    if (entry.timestamp >= oneWeekAgo) weekly += savings;
    
    if (entry.timestamp >= oneMonthAgo) {
      monthly += savings;
      categoryTotals[entry.category] = (categoryTotals[entry.category] || 0) + savings;
      cardUsageCount[entry.cardRecommended] = (cardUsageCount[entry.cardRecommended] || 0) + 1;
    }
  });
  
  let mostUsedCard = null, maxCount = 0;
  for (const [cardId, count] of Object.entries(cardUsageCount)) {
    if (count > maxCount) {
      maxCount = count;
      mostUsedCard = cardId;
    }
  }
  
  const stats = {
    daily,
    weekly,
    monthly,
    allTime,
    recommendationCount: log.length,
    topCategories: categoryTotals,
    mostUsedCard,
    lastUpdated: now
  };
  
  await chrome.storage.local.set({ [SAVINGS_STATS_KEY]: stats });
  console.log('[Rewardly] Savings stats updated');
}

// Track analytics event
async function trackAnalyticsEvent(eventName, properties = {}) {
  const ANALYTICS_LOG_KEY = 'rewardly_analytics_log';
  const MAX_LOG_SIZE = 5000;
  
  const stored = await chrome.storage.local.get(ANALYTICS_LOG_KEY);
  const log = stored[ANALYTICS_LOG_KEY] || [];
  
  const event = {
    timestamp: Date.now(),
    event: eventName,
    properties
  };
  
  log.push(event);
  
  if (log.length > MAX_LOG_SIZE) {
    log.splice(0, log.length - MAX_LOG_SIZE);
  }
  
  await chrome.storage.local.set({ [ANALYTICS_LOG_KEY]: log });
  console.log('[Rewardly Analytics]', eventName, properties);
}

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateBadge') {
    updateExtensionBadge(sender.tab.id, message.text, message.color);
  }
});

// Update extension icon badge
async function updateExtensionBadge(tabId, text, color) {
  try {
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    console.log(`Badge updated for tab ${tabId}: ${text} (${color})`);
  } catch (error) {
    console.error('Failed to update badge:', error);
  }
}

// Clear badge when tab closes or navigates away
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
  }
});
