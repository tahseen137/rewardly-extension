// Rewardly Extension — Content Script
// Day 3: Merchant detection + smart checkout popup with dismiss/blacklist

// Import merchants data (will be loaded dynamically)
let merchantsData = null;
let cardsData = null;
let loyaltyData = null;
let userSelectedLoyalty = [];
let userSelectedCards = [];
let currentMerchant = null;
let checkoutContext = null;
let settings = {
  enabled: true,
  checkoutOnly: false,
  blacklist: []
};

// Extract root domain from current page URL
function extractRootDomain(hostname) {
  // Remove 'www.' prefix
  if (hostname.startsWith('www.')) {
    hostname = hostname.substring(4);
  }
  
  // Handle subdomains (shop.loblaws.ca → loblaws.ca)
  const parts = hostname.split('.');
  
  // If it's a standard .ca/.com domain with subdomain
  if (parts.length > 2) {
    // Keep last two parts (e.g., loblaws.ca from shop.loblaws.ca)
    return parts.slice(-2).join('.');
  }
  
  return hostname;
}

// Detect merchant from current page
function detectMerchant() {
  const hostname = window.location.hostname;
  const rootDomain = extractRootDomain(hostname);
  
  console.log('[Rewardly] Detecting merchant:', { hostname, rootDomain });
  
  if (!merchantsData || !merchantsData.merchants) {
    console.log('[Rewardly] Merchants data not loaded yet');
    return null;
  }
  
  // Try exact hostname match first
  if (merchantsData.merchants[hostname]) {
    return {
      domain: hostname,
      ...merchantsData.merchants[hostname]
    };
  }
  
  // Try root domain match
  if (merchantsData.merchants[rootDomain]) {
    return {
      domain: rootDomain,
      ...merchantsData.merchants[rootDomain]
    };
  }
  
  console.log('[Rewardly] Merchant not recognized, defaulting to general');
  
  // Unknown merchant - default to general category
  return {
    domain: rootDomain,
    name: hostname,
    category: 'general',
    subcategory: null
  };
}

// Load merchants and cards data
async function loadData() {
  try {
    // Load merchants data
    const merchantsUrl = chrome.runtime.getURL('data/merchants.json');
    const merchantsResponse = await fetch(merchantsUrl);
    merchantsData = await merchantsResponse.json();
    
    // Load cards from Supabase cache (primary) or bundled data (fallback)
    const CARDS_CACHE_KEY = 'rewardly_cards_cache';
    const stored = await chrome.storage.local.get(CARDS_CACHE_KEY);
    
    if (stored[CARDS_CACHE_KEY] && stored[CARDS_CACHE_KEY].cards && stored[CARDS_CACHE_KEY].cards.length > 0) {
      cardsData = stored[CARDS_CACHE_KEY];
      console.log('[Rewardly] Loaded', cardsData.cards.length, 'cards from Supabase cache');
    } else {
      // Fallback to bundled data (should rarely happen)
      console.warn('[Rewardly] Supabase cache empty, using bundled data');
      const cardsUrl = chrome.runtime.getURL('data/cards.json');
      const cardsResponse = await fetch(cardsUrl);
      cardsData = await cardsResponse.json();
      console.log('[Rewardly] Loaded', cardsData.cards.length, 'cards from bundled fallback');
    }
    
    // Load loyalty data
    try {
      const loyaltyUrl = chrome.runtime.getURL('data/loyalty.json');
      const loyaltyResponse = await fetch(loyaltyUrl);
      loyaltyData = await loyaltyResponse.json();
    } catch (e) {
      console.log('[Rewardly] Loyalty data not available:', e.message);
      loyaltyData = null;
    }

    console.log('[Rewardly] Data loaded:', {
      merchants: Object.keys(merchantsData.merchants).length,
      cards: cardsData.cards.length,
      loyalty: loyaltyData ? Object.keys(loyaltyData.programs || {}).length : 0,
      source: cardsData.source || 'bundled'
    });
  } catch (error) {
    console.error('[Rewardly] Error loading data:', error);
  }
}

// Load user's selected cards from storage
async function loadUserCards() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(['rewardly_user_cards', 'rewardly_user_loyalty'], (result) => {
      if (chrome.runtime.lastError) {
        console.error('[Rewardly] Error loading user cards:', chrome.runtime.lastError);
        reject(chrome.runtime.lastError);
        return;
      }
      
      userSelectedCards = result.rewardly_user_cards || [];
      userSelectedLoyalty = result.rewardly_user_loyalty || [];
      console.log('[Rewardly] User has', userSelectedCards.length, 'cards and', userSelectedLoyalty.length, 'loyalty programs selected');
      resolve(userSelectedCards);
    });
  });
}

// Load user settings
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['rewardly_settings'], (result) => {
      if (result.rewardly_settings) {
        settings = { ...settings, ...result.rewardly_settings };
      }
      console.log('[Rewardly] Settings loaded:', settings);
      resolve(settings);
    });
  });
}

// Check if current site is blacklisted
function isBlacklisted() {
  const hostname = window.location.hostname;
  return settings.blacklist.some(domain => 
    hostname === domain || hostname.endsWith('.' + domain)
  );
}

// Blacklist current site
async function blacklistSite() {
  const hostname = window.location.hostname;
  const rootDomain = extractRootDomain(hostname);
  
  if (!settings.blacklist.includes(rootDomain)) {
    settings.blacklist.push(rootDomain);
    await chrome.storage.sync.set({ rewardly_settings: settings });
    console.log('[Rewardly] Blacklisted:', rootDomain);
  }
  
  // Remove popup
  const popup = document.getElementById('rewardly-popup');
  if (popup) {
    popup.remove();
  }
}

// Get full card objects for user's selected card IDs
function getUserCardObjects() {
  if (!cardsData || !cardsData.cards) {
    return [];
  }
  
  return userSelectedCards
    .map(cardId => cardsData.cards.find(c => c.id === cardId))
    .filter(Boolean);
}

// Rank cards using best-card algorithm
// Supports BOTH data formats:
//   - Supabase format: card.categoryRewards[] array with {category, rewardRate}
//   - Legacy bundled format: card.categories{} object with {multiplier, pointValue, effectiveCashback}
function rankCards(userCards, category) {
  if (!userCards || userCards.length === 0) {
    return [];
  }

  if (!category) {
    category = 'general';
  }

  const rankedCards = userCards.map(card => {
    let multiplier, pointValue, effectiveCashback;

    // Try Supabase format first (categoryRewards array)
    if (card.categoryRewards && Array.isArray(card.categoryRewards)) {
      const match = card.categoryRewards.find(r => r.category === category);
      multiplier = match ? match.rewardRate : (card.baseRewardRate || 1);
      
      // Calculate effective cashback using same logic as rewardly.ca
      const rewardType = card.rewardType || 'points';
      if (rewardType === 'cashback') {
        effectiveCashback = multiplier / 100; // cashback is already percentage
        pointValue = 1;
      } else {
        const valuation = card.optimalRateCents || card.pointValuation || 1;
        pointValue = valuation / 100; // cents to dollars
        effectiveCashback = multiplier * pointValue;
      }
    }
    // Legacy bundled format (categories object)
    else if (card.categories && card.categories[category]) {
      const categoryData = card.categories[category];
      multiplier = categoryData.multiplier || 1;
      pointValue = categoryData.pointValue || 0.01;
      effectiveCashback = categoryData.effectiveCashback || (multiplier * pointValue);
    }
    // Fallback: use base rate
    else {
      multiplier = card.baseRewardRate || 1;
      pointValue = (card.pointValuation || 1) / 100;
      effectiveCashback = multiplier * pointValue;
      
      // Check legacy general category
      if (card.categories && card.categories.general) {
        multiplier = card.categories.general.multiplier || multiplier;
        pointValue = card.categories.general.pointValue || pointValue;
        effectiveCashback = card.categories.general.effectiveCashback || effectiveCashback;
      }
    }

    return {
      ...card,
      effectiveCashback,
      multiplier,
      pointValue
    };
  });

  rankedCards.sort((a, b) => {
    if (b.effectiveCashback !== a.effectiveCashback) {
      return b.effectiveCashback - a.effectiveCashback;
    }
    return (a.annualFee || 0) - (b.annualFee || 0);
  });

  return rankedCards;
}

// Create floating popup with best card recommendation
function createRecommendationPopup(merchant, bestCard, allRanked, checkoutCtx) {
  // Check if popup already exists
  if (document.getElementById('rewardly-popup')) {
    return;
  }
  
  const isCheckout = checkoutCtx && checkoutCtx.isCheckout;
  const cartTotal = checkoutCtx && checkoutCtx.cartTotal || 100;
  
  const popup = document.createElement('div');
  popup.id = 'rewardly-popup';
  popup.className = isCheckout ? 'rewardly-popup rewardly-checkout-mode' : 'rewardly-popup';
  
  const cashbackPercent = (bestCard.effectiveCashback * 100).toFixed(1);
  const multiplier = bestCard.multiplier || 1;
  const pointValue = bestCard.pointValue || 0;
  
  // Check for loyalty programs at this merchant
  const loyaltyEarnings = calculateLoyaltyEarnings(merchant.domain, cartTotal);
  
  // Calculate combined earnings if loyalty program available
  let combinedRate = bestCard.effectiveCashback;
  let combinedEarningsHtml = '';
  
  if (loyaltyEarnings && loyaltyEarnings.total > 0) {
    combinedRate = bestCard.effectiveCashback + (loyaltyEarnings.total / cartTotal);
    const combinedPercent = (combinedRate * 100).toFixed(1);
    
    combinedEarningsHtml = `
      <div class="rewardly-loyalty-earnings">
        <div class="loyalty-program-name">${loyaltyEarnings.programName}</div>
        <div class="loyalty-combined">
          Combined: <strong>${combinedPercent}% total back</strong>
        </div>
        <div class="loyalty-breakdown">
          ${cashbackPercent}% card + ${((loyaltyEarnings.total / cartTotal) * 100).toFixed(1)}% loyalty
        </div>
      </div>
    `;
  }
  
  // Calculate estimated savings if cart total available
  let savingsHtml = '';
  if (checkoutCtx && checkoutCtx.cartTotal && checkoutCtx.cartTotal > 0) {
    const cardSavings = checkoutCtx.cartTotal * bestCard.effectiveCashback;
    const totalSavings = loyaltyEarnings ? cardSavings + loyaltyEarnings.total : cardSavings;
    
    savingsHtml = `
      <div class="rewardly-savings-estimate">
        Earn <strong>$${totalSavings.toFixed(2)}</strong> on this ${formatCurrency(checkoutCtx.cartTotal)} purchase
      </div>
    `;
  }
  
  // Build earn rate explanation
  let earnRateHtml = '';
  if (multiplier > 1 && pointValue > 0) {
    earnRateHtml = `
      <div class="rewardly-earn-rate">
        ${multiplier}x points = ${(pointValue * 100).toFixed(1)}¢/$ back
      </div>
    `;
  }
  
  popup.innerHTML = `
    <div class="rewardly-popup-header">
      <span class="rewardly-logo">💳 Rewardly</span>
      <button class="rewardly-close" id="rewardly-close-btn" aria-label="Close">×</button>
    </div>
    <div class="rewardly-popup-body">
      ${isCheckout ? '<div class="rewardly-checkout-badge">💰 Checkout detected</div>' : ''}
      <div class="rewardly-merchant">${merchant.name}</div>
      <div class="rewardly-recommendation">
        <strong>Best card:</strong> ${bestCard.name}
      </div>
      <div class="rewardly-cashback">
        ${cashbackPercent}% back
      </div>
      ${earnRateHtml}
      ${combinedEarningsHtml}
      ${savingsHtml}
      <div class="rewardly-issuer">
        ${bestCard.issuer}${bestCard.rewardProgram ? ' • ' + bestCard.rewardProgram : ''}
      </div>
      ${allRanked.length > 1 ? `
        <button class="rewardly-expand" id="rewardly-expand-btn">
          See all ${allRanked.length} cards ▼
        </button>
        <div class="rewardly-all-cards" id="rewardly-all-cards" style="display: none;">
          ${allRanked.slice(1).map((card, i) => `
            <div class="rewardly-card-item">
              <div class="rewardly-card-rank">${i + 2}.</div>
              <div class="rewardly-card-info">
                <div class="rewardly-card-name">${card.name}</div>
                <div class="rewardly-card-cashback">${(card.effectiveCashback * 100).toFixed(1)}% back</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      <div class="rewardly-actions">
        <button class="rewardly-action-btn" id="rewardly-blacklist-btn">
          Don't show on this site
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(popup);
  
  // Add styles if not already present
  injectStyles();
  
  // Auto-hide after 10 seconds
  const autoHideTimer = setTimeout(() => {
    if (popup.parentNode) {
      popup.classList.add('rewardly-hiding');
      setTimeout(() => popup.remove(), 300);
    }
  }, 10000);
  
  // Add event listeners
  document.getElementById('rewardly-close-btn').addEventListener('click', () => {
    clearTimeout(autoHideTimer);
    popup.classList.add('rewardly-hiding');
    setTimeout(() => popup.remove(), 300);
  });
  
  document.getElementById('rewardly-blacklist-btn').addEventListener('click', async () => {
    clearTimeout(autoHideTimer);
    await blacklistSite();
  });
  
  const expandBtn = document.getElementById('rewardly-expand-btn');
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      const allCards = document.getElementById('rewardly-all-cards');
      if (allCards.style.display === 'none') {
        allCards.style.display = 'block';
        expandBtn.textContent = `Hide other cards ▲`;
      } else {
        allCards.style.display = 'none';
        expandBtn.textContent = `See all ${allRanked.length} cards ▼`;
      }
    });
  }
}

// Helper: format currency
function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

// Calculate loyalty program earnings
function calculateLoyaltyEarnings(merchantDomain, amount) {
  if (!loyaltyData || !loyaltyData.programs || userSelectedLoyalty.length === 0) {
    return null;
  }
  
  // Find applicable loyalty programs for this merchant
  for (const programId of userSelectedLoyalty) {
    const program = loyaltyData.programs[programId];
    if (!program || !program.merchants) continue;
    
    if (program.merchants[merchantDomain]) {
      const merchantData = program.merchants[merchantDomain];
      const pointsRate = merchantData.promoRate || merchantData.baseRate;
      const pointValue = program.pointValueOptimized || program.pointValue;
      
      const pointsEarned = amount * pointsRate;
      const cashValue = pointsEarned * pointValue;
      
      return {
        programId: program.id,
        programName: program.name,
        pointsEarned: pointsEarned.toFixed(0),
        pointValue,
        total: cashValue
      };
    }
  }
  
  return null;
}

// Log savings event (imported from lib/savings.js logic)
async function logSavingsEvent(event) {
  const SAVINGS_LOG_KEY = 'rewardly_savings_log';
  
  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  const log = stored[SAVINGS_LOG_KEY] || [];
  
  const entry = {
    timestamp: Date.now(),
    merchant: event.merchant,
    category: event.category,
    cardRecommended: event.cardRecommended,
    estimatedSavings: event.estimatedSavings || 0,
    wasCheckout: event.wasCheckout || false,
    url: event.url || window.location.href
  };
  
  log.push(entry);
  
  // Keep only last 1000 events
  if (log.length > 1000) {
    log.splice(0, log.length - 1000);
  }
  
  await chrome.storage.local.set({ [SAVINGS_LOG_KEY]: log });
  
  console.log('[Rewardly Savings] Logged:', entry);
}

// Inject CSS styles
function injectStyles() {
  if (document.getElementById('rewardly-styles')) {
    return; // Already injected
  }
  
  const styles = document.createElement('style');
  styles.id = 'rewardly-styles';
  
  // Detect dark mode
  const darkMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  styles.textContent = `
    .rewardly-popup {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 320px;
      background: ${darkMode ? '#1f2937' : 'white'};
      color: ${darkMode ? '#f9fafb' : '#1f2937'};
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, ${darkMode ? '0.4' : '0.15'});
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      z-index: 999999;
      animation: slideIn 0.3s ease-out;
      transition: transform 0.3s ease, opacity 0.3s ease;
    }
    
    .rewardly-popup.rewardly-checkout-mode {
      width: 360px;
      box-shadow: 0 8px 30px rgba(0, 0, 0, ${darkMode ? '0.6' : '0.25'});
    }
    
    .rewardly-popup.rewardly-hiding {
      transform: translateY(20px);
      opacity: 0;
    }
    
    @keyframes slideIn {
      from {
        transform: translateY(20px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
    
    .rewardly-popup-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      border-bottom: 1px solid ${darkMode ? '#374151' : '#e5e7eb'};
    }
    
    .rewardly-logo {
      font-weight: 600;
      font-size: 14px;
      color: ${darkMode ? '#f9fafb' : '#1f2937'};
    }
    
    .rewardly-close {
      background: none;
      border: none;
      font-size: 24px;
      color: ${darkMode ? '#9ca3af' : '#9ca3af'};
      cursor: pointer;
      padding: 0;
      line-height: 1;
      transition: color 0.2s;
    }
    
    .rewardly-close:hover {
      color: ${darkMode ? '#d1d5db' : '#4b5563'};
    }
    
    .rewardly-popup-body {
      padding: 16px;
    }
    
    .rewardly-checkout-badge {
      display: inline-block;
      background: #10b981;
      color: white;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 8px;
      border-radius: 4px;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .rewardly-merchant {
      font-size: 12px;
      color: ${darkMode ? '#9ca3af' : '#6b7280'};
      margin-bottom: 8px;
    }
    
    .rewardly-recommendation {
      font-size: 14px;
      color: ${darkMode ? '#d1d5db' : '#374151'};
      margin-bottom: 4px;
    }
    
    .rewardly-recommendation strong {
      font-weight: 600;
    }
    
    .rewardly-cashback {
      font-size: 32px;
      font-weight: 700;
      color: #10b981;
      margin: 8px 0;
    }
    
    .rewardly-checkout-mode .rewardly-cashback {
      font-size: 40px;
    }
    
    .rewardly-earn-rate {
      font-size: 13px;
      color: ${darkMode ? '#9ca3af' : '#6b7280'};
      margin-bottom: 8px;
    }
    
    .rewardly-savings-estimate {
      background: ${darkMode ? '#065f46' : '#d1fae5'};
      color: ${darkMode ? '#d1fae5' : '#065f46'};
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 13px;
      margin: 8px 0;
    }
    
    .rewardly-savings-estimate strong {
      font-weight: 700;
    }
    
    .rewardly-issuer {
      font-size: 12px;
      color: ${darkMode ? '#9ca3af' : '#6b7280'};
      margin-bottom: 12px;
    }
    
    .rewardly-loyalty-earnings {
      background: ${darkMode ? '#065f46' : '#d1fae5'};
      padding: 12px;
      border-radius: 6px;
      margin: 12px 0;
    }
    
    .loyalty-program-name {
      font-size: 11px;
      color: ${darkMode ? '#a7f3d0' : '#065f46'};
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    
    .loyalty-combined {
      font-size: 14px;
      color: ${darkMode ? '#d1fae5' : '#065f46'};
      margin-bottom: 4px;
    }
    
    .loyalty-combined strong {
      font-weight: 700;
    }
    
    .loyalty-breakdown {
      font-size: 12px;
      color: ${darkMode ? '#6ee7b7' : '#047857'};
    }
    
    .rewardly-expand {
      width: 100%;
      padding: 8px;
      background: ${darkMode ? '#374151' : '#f3f4f6'};
      border: none;
      border-radius: 6px;
      font-size: 13px;
      color: ${darkMode ? '#d1d5db' : '#4b5563'};
      cursor: pointer;
      transition: background 0.2s;
    }
    
    .rewardly-expand:hover {
      background: ${darkMode ? '#4b5563' : '#e5e7eb'};
    }
    
    .rewardly-all-cards {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid ${darkMode ? '#374151' : '#e5e7eb'};
    }
    
    .rewardly-card-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 0;
    }
    
    .rewardly-card-rank {
      font-size: 14px;
      font-weight: 600;
      color: #9ca3af;
      min-width: 20px;
    }
    
    .rewardly-card-info {
      flex: 1;
    }
    
    .rewardly-card-name {
      font-size: 13px;
      color: ${darkMode ? '#d1d5db' : '#374151'};
      font-weight: 500;
    }
    
    .rewardly-card-cashback {
      font-size: 12px;
      color: #10b981;
      font-weight: 600;
    }
    
    .rewardly-actions {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid ${darkMode ? '#374151' : '#e5e7eb'};
    }
    
    .rewardly-action-btn {
      width: 100%;
      padding: 8px;
      background: transparent;
      border: 1px solid ${darkMode ? '#4b5563' : '#d1d5db'};
      border-radius: 6px;
      font-size: 12px;
      color: ${darkMode ? '#9ca3af' : '#6b7280'};
      cursor: pointer;
      transition: all 0.2s;
    }
    
    .rewardly-action-btn:hover {
      background: ${darkMode ? '#374151' : '#f3f4f6'};
      border-color: ${darkMode ? '#6b7280' : '#9ca3af'};
    }
  `;
  
  document.head.appendChild(styles);
}

// Show recommendation if merchant is recognized and user has cards
async function showRecommendation() {
  // Load settings first
  await loadSettings();
  
  // Check if extension is enabled
  if (!settings.enabled) {
    console.log('[Rewardly] Extension disabled in settings');
    return;
  }
  
  // Check if site is blacklisted
  if (isBlacklisted()) {
    console.log('[Rewardly] Site is blacklisted');
    return;
  }
  
  // Detect checkout context
  checkoutContext = getCheckoutContext();
  console.log('[Rewardly] Checkout context:', checkoutContext);
  
  // If checkoutOnly mode, only show on checkout pages
  if (settings.checkoutOnly && !checkoutContext.isCheckout) {
    console.log('[Rewardly] checkoutOnly mode - not a checkout page');
    return;
  }
  
  // Load user's selected cards
  await loadUserCards();
  
  // Check if user has any cards selected
  if (userSelectedCards.length === 0) {
    console.log('[Rewardly] No cards selected - skipping recommendation');
    return;
  }
  
  // Detect current merchant
  currentMerchant = detectMerchant();
  
  if (!currentMerchant) {
    console.log('[Rewardly] Could not detect merchant');
    return;
  }
  
  console.log('[Rewardly] Detected merchant:', currentMerchant);
  
  // Get full card objects
  const userCards = getUserCardObjects();
  
  if (userCards.length === 0) {
    console.log('[Rewardly] No valid card objects found');
    return;
  }
  
  // Rank cards for this merchant category
  const rankedCards = rankCards(userCards, currentMerchant.category);
  
  if (rankedCards.length === 0) {
    console.log('[Rewardly] No ranked cards');
    return;
  }
  
  const bestCard = rankedCards[0];
  
  console.log('[Rewardly] Best card:', bestCard.name, `(${(bestCard.effectiveCashback * 100).toFixed(1)}%)`);
  
  // Calculate estimated savings
  const estimatedSavings = checkoutContext.cartTotal 
    ? checkoutContext.cartTotal * bestCard.effectiveCashback 
    : 0;
  
  // Log recommendation to savings tracker
  await logSavingsEvent({
    merchant: currentMerchant.name,
    category: currentMerchant.category,
    cardRecommended: bestCard.id,
    estimatedSavings,
    wasCheckout: checkoutContext.isCheckout,
    url: window.location.href
  });
  
  // Update extension badge on all recognized merchant pages
  updateBadge(bestCard, currentMerchant);

  // Floating popup only appears on checkout/payment pages to avoid interrupting browsing.
  // Checkout is detected via URL patterns (/checkout, /cart, /payment, etc.) or
  // credit card form elements (input[autocomplete*="cc"], Stripe/PayPal iframes).
  if (!checkoutContext.isCheckout) {
    console.log('[Rewardly] Not a checkout page — badge shown, popup suppressed');
    return;
  }

  // Create and show popup
  try {
    createRecommendationPopup(currentMerchant, bestCard, rankedCards, checkoutContext);
    console.log('[Rewardly] Popup created successfully');
  } catch (e) {
    console.error('[Rewardly] Popup creation failed:', e);
  }
}

// Update extension badge with best card
function updateBadge(bestCard, merchant) {
  // Get card abbreviation (e.g., "AC" for Amex Cobalt)
  const abbrev = getCardAbbreviation(bestCard.name);
  
  // Determine badge color based on cashback
  let color;
  if (bestCard.effectiveCashback >= 0.05) {
    color = '#10b981'; // Green - high savings
  } else if (bestCard.effectiveCashback >= 0.02) {
    color = '#f59e0b'; // Yellow - medium savings
  } else {
    color = '#6b7280'; // Gray - low savings
  }
  
  // Send message to background script to update badge
  chrome.runtime.sendMessage({
    action: 'updateBadge',
    text: abbrev,
    color: color,
    merchant: merchant.name
  });
}

// Get card abbreviation from name
function getCardAbbreviation(cardName) {
  // Handle common patterns
  if (cardName.includes('Amex') || cardName.includes('American Express')) {
    if (cardName.includes('Cobalt')) return 'AC';
    if (cardName.includes('Gold')) return 'AG';
    if (cardName.includes('Platinum')) return 'AP';
    return 'AX';
  }
  
  // Take first letters of first two words
  const words = cardName.split(' ').filter(w => w.length > 2);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  
  // Fallback: first two letters
  return cardName.substring(0, 2).toUpperCase();
}

// Inline checkout detector functions
function getCheckoutContext() {
  const isCheckout = isCheckoutPage();
  const cartTotal = isCheckout ? extractCartTotal() : null;
  
  return {
    isCheckout,
    cartTotal,
    url: window.location.href,
    pathname: window.location.pathname
  };
}

function isCheckoutPage() {
  return isCheckoutURL() || hasPaymentForm();
}

function isCheckoutURL() {
  const checkoutPatterns = [
    /\/checkout/i,
    /\/cart/i,
    /\/payment/i,
    /\/pay/i,
    /\/order/i,
    /\/billing/i,
    /\/purchase/i,
    /\/basket/i,
    /\/bag/i,
    /\/confirm/i
  ];
  
  const url = window.location.href;
  const pathname = window.location.pathname;
  
  return checkoutPatterns.some(pattern => 
    pattern.test(url) || pattern.test(pathname)
  );
}

function hasPaymentForm() {
  const paymentSelectors = [
    'input[name*="card"]',
    'input[name*="cvv"]',
    'input[name*="credit"]',
    'input[autocomplete="cc-number"]',
    'input[autocomplete="cc-exp"]',
    'input[autocomplete="cc-csc"]',
    '[class*="payment"]',
    '[id*="payment"]',
    'iframe[src*="stripe"]',
    'iframe[src*="paypal"]'
  ];
  
  return paymentSelectors.some(selector => {
    try {
      return document.querySelector(selector) !== null;
    } catch (e) {
      return false;
    }
  });
}

function extractCartTotal() {
  const totalSelectors = [
    '[class*="total"]',
    '[id*="total"]',
    '[class*="grand-total"]',
    '[id*="order-total"]'
  ];
  
  for (const selector of totalSelectors) {
    try {
      const elements = document.querySelectorAll(selector);
      
      for (const el of elements) {
        const text = el.textContent || '';
        const matches = text.match(/\$?\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
        
        if (matches && matches[1]) {
          const amount = parseFloat(matches[1].replace(/,/g, ''));
          if (amount >= 1 && amount <= 100000) {
            return amount;
          }
        }
      }
    } catch (e) {
      continue;
    }
  }
  
  return null;
}

// Initialize
async function init() {
  console.log('[Rewardly] Content script initializing...');
  
  // Load data
  await loadData();
  
  // Wait a bit for page to load, then show recommendation
  setTimeout(showRecommendation, 1000);
}

// Run on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
