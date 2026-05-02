// Rewardly Extension — Popup Logic
// Manages card selection, storage, savings UI, and local Sage recommendations

const USER_CARDS_KEY = 'rewardly_user_cards';
const CARDS_CACHE_KEY = 'rewardly_cards_cache';
const SAVINGS_LOG_KEY = 'rewardly_savings_log';
const SAVINGS_STATS_KEY = 'rewardly_savings_stats';

const SAGE_SAMPLE_AMOUNT = 100;
const DEFAULT_SAGE_CATEGORIES = ['groceries', 'gas', 'dining', 'drugstore', 'travel', 'general'];

let allCards = [];
let userCards = [];
let currentTab = 'cards';
let merchantEntries = [];

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  try {
    displayVersion();
    await Promise.all([loadCards(), loadMerchants()]);
    await loadUserCards();
    renderUI();
    await showAffiliateRecommendation();
    attachEventListeners();
    attachTabListeners();
    initializeSage();
  } catch (error) {
    console.error('[Rewardly Popup] Initialization error:', error);
    document.body.innerHTML = '<div style="padding: 20px; text-align: center; color: #ef4444;">Failed to load Rewardly. Please refresh or reinstall the extension.</div>';
  }
});

// Display version number
function displayVersion() {
  const manifest = chrome.runtime.getManifest();
  const versionEl = document.getElementById('version');
  if (versionEl) {
    versionEl.textContent = `v${manifest.version}`;
  }
}

// Load all cards from Supabase cache (primary) or fetch directly (fallback)
async function loadCards() {
  try {
    const stored = await chrome.storage.local.get(CARDS_CACHE_KEY);
    if (stored[CARDS_CACHE_KEY] && stored[CARDS_CACHE_KEY].cards && stored[CARDS_CACHE_KEY].cards.length > 0) {
      allCards = stored[CARDS_CACHE_KEY].cards || [];
      allCards = normalizeCardsForSage(allCards);
      await enrichCardsWithBundledMetadata();
      console.log('[Popup] Loaded', allCards.length, 'cards from Supabase cache');
      return;
    }

    console.log('[Popup] Cache empty, fetching directly from Supabase...');
    if (typeof fetchCardsFromSupabase === 'function') {
      const supabaseData = await fetchCardsFromSupabase();
      allCards = normalizeCardsForSage(supabaseData.cards || []);
      await chrome.storage.local.set({ [CARDS_CACHE_KEY]: { ...supabaseData, cards: allCards } });
      await enrichCardsWithBundledMetadata();
      console.log('[Popup] Fetched', allCards.length, 'cards from Supabase');
      return;
    }

    console.warn('[Popup] Supabase unavailable, falling back to bundled data');
    const response = await fetch(chrome.runtime.getURL('data/cards.json'));
    const data = await response.json();
    allCards = normalizeCardsForSage(data.cards || []);
    await enrichCardsWithBundledMetadata();
    console.log('[Popup] Loaded', allCards.length, 'cards from bundled fallback');
  } catch (error) {
    console.error('[Popup] Failed to load cards:', error);
    try {
      const response = await fetch(chrome.runtime.getURL('data/cards.json'));
      const data = await response.json();
      allCards = normalizeCardsForSage(data.cards || []);
      await enrichCardsWithBundledMetadata();
    } catch (fallbackError) {
      console.error('[Popup] All card loading methods failed:', fallbackError);
    }
  }
}

async function enrichCardsWithBundledMetadata() {
  try {
    const response = await fetch(chrome.runtime.getURL('data/cards.json'));
    const data = await response.json();
    const bundledMap = new Map((data.cards || []).map(card => [card.id, card]));

    allCards = allCards.map(card => {
      const bundled = bundledMap.get(card.id);
      if (!bundled) return card;

      return {
        ...card,
        affiliateUrl: card.affiliateUrl || bundled.affiliateUrl || '',
        features: card.features || bundled.features || [],
        signupBonusText: card.signupBonusText || bundled.signupBonus || '',
        signupSpendRequired: card.signupSpendRequired || bundled.signupSpendRequired || 0,
        signupTimeframe: card.signupTimeframe || bundled.signupTimeframe || '',
        network: card.network || bundled.network || 'Visa'
      };
    });
  } catch (error) {
    console.warn('[Popup] Failed to enrich card metadata from bundled data:', error);
  }
}

function normalizeCardsForSage(cards) {
  return (cards || []).map(card => {
    const normalized = { ...card };
    const rewardType = normalized.rewardType || inferRewardType(normalized);
    normalized.rewardType = rewardType;

    if (!normalized.pointValuation && normalized.categories && normalized.categories.general && normalized.categories.general.pointValue) {
      normalized.pointValuation = normalized.categories.general.pointValue * 100;
    }

    if (!normalized.optimalRateCents && normalized.pointValuation) {
      normalized.optimalRateCents = normalized.pointValuation;
    }

    if (!normalized.baseRewardRate) {
      if (normalized.categories && normalized.categories.general && normalized.categories.general.multiplier != null) {
        normalized.baseRewardRate = normalized.categories.general.multiplier;
      } else {
        normalized.baseRewardRate = rewardType === 'cashback' ? 0 : 1;
      }
    }

    if (!normalized.categoryRewards || !Array.isArray(normalized.categoryRewards)) {
      const categoryRewards = [];
      Object.entries(normalized.categories || {}).forEach(([category, data]) => {
        if (category === 'general') return;
        categoryRewards.push({
          category,
          rewardRate: data.multiplier,
          description: '',
          hasSpendLimit: false,
          spendLimit: null,
          spendLimitPeriod: null
        });
      });
      normalized.categoryRewards = categoryRewards;
    }

    if (!normalized.categories) {
      const legacyCategories = {};
      const pointValue = (normalized.optimalRateCents || normalized.pointValuation || 1) / 100;
      (normalized.categoryRewards || []).forEach(cr => {
        const effectiveCashback = rewardType === 'cashback'
          ? (cr.rewardRate / 100)
          : (cr.rewardRate * pointValue);

        legacyCategories[cr.category] = {
          multiplier: cr.rewardRate,
          pointValue,
          effectiveCashback
        };
      });

      const baseEffectiveCashback = rewardType === 'cashback'
        ? (normalized.baseRewardRate / 100)
        : (normalized.baseRewardRate * pointValue);

      legacyCategories.general = {
        multiplier: normalized.baseRewardRate,
        pointValue,
        effectiveCashback: baseEffectiveCashback
      };

      normalized.categories = legacyCategories;
    }

    return normalized;
  });
}

function inferRewardType(card) {
  const raw = (card.rewardType || card.rewardsType || card.rewardProgram || '').toString().toLowerCase();
  if (raw.includes('cash')) return 'cashback';
  if (raw.includes('mile')) return 'miles';
  return 'points';
}

async function loadMerchants() {
  try {
    const response = await fetch(chrome.runtime.getURL('data/merchants.json'));
    const data = await response.json();
    merchantEntries = Object.entries(data.merchants || {}).map(([domain, merchant]) => {
      const domainKey = domain.replace(/^www\./, '').replace(/\.(ca|com)$/i, '').replace(/[-.]/g, ' ');
      return {
        domain,
        name: merchant.name,
        category: merchant.category,
        subcategory: merchant.subcategory,
        normalizedName: normalizeText(merchant.name || ''),
        normalizedDomain: normalizeText(domainKey)
      };
    });
  } catch (error) {
    console.warn('[Popup] Failed to load merchants:', error);
    merchantEntries = [];
  }
}

// Load user's selected cards
async function loadUserCards() {
  const stored = await chrome.storage.sync.get(USER_CARDS_KEY);
  userCards = stored[USER_CARDS_KEY] || [];
}

// Save user's selected cards
async function saveUserCards() {
  await chrome.storage.sync.set({ [USER_CARDS_KEY]: userCards });
}

// Render UI based on state
function renderUI() {
  const emptyState = document.getElementById('empty-state');
  const cardList = document.getElementById('card-list');

  if (userCards.length === 0) {
    emptyState.classList.remove('hidden');
    cardList.classList.add('hidden');
  } else {
    emptyState.classList.add('hidden');
    cardList.classList.remove('hidden');
    renderUserCards();
  }

  updateFooterState();
}

function updateFooterState() {
  const addCardBtn = document.getElementById('add-card-btn');
  if (!addCardBtn) return;
  const shouldShow = userCards.length > 0 && currentTab === 'cards';
  addCardBtn.classList.toggle('hidden', !shouldShow);
}

// Render user's selected cards
function renderUserCards() {
  const cardList = document.getElementById('card-list');
  cardList.innerHTML = '';

  userCards.forEach(cardId => {
    const card = allCards.find(c => c.id === cardId);
    if (!card) return;

    const cardEl = document.createElement('div');
    cardEl.className = 'card-item';

    const bestCategory = getBestCategory(card);

    cardEl.innerHTML = `
      <div class="card-info">
        <h3>${escapeHtml(card.name)}</h3>
        <p>${escapeHtml(card.issuer)} • $${Number(card.annualFee || 0).toFixed(2)}/year</p>
        ${bestCategory ? `<span class="best-category">Best: ${escapeHtml(formatCategoryName(bestCategory.name))} (${(bestCategory.rate * 100).toFixed(1)}%)</span>` : ''}
      </div>
      <button class="btn-remove" data-card-id="${card.id}">Remove</button>
    `;

    cardList.appendChild(cardEl);
  });

  document.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const cardId = e.target.dataset.cardId;
      removeCard(cardId);
    });
  });
}

// Get best category for a card
function getBestCategory(card) {
  const categories = card.categories || {};
  let bestCategory = null;
  let highestRate = 0;

  for (const [name, data] of Object.entries(categories)) {
    if (data.effectiveCashback > highestRate) {
      highestRate = data.effectiveCashback;
      bestCategory = { name, rate: data.effectiveCashback };
    }
  }

  return bestCategory;
}

// Remove a card
async function removeCard(cardId) {
  userCards = userCards.filter(id => id !== cardId);
  await saveUserCards();
  renderUI();
  renderSageWelcome();
}

// Show card picker
function showCardPicker() {
  const picker = document.getElementById('card-picker');
  picker.classList.remove('hidden');
  renderAvailableCards();
  document.getElementById('card-search').focus();
}

// Hide card picker
function hideCardPicker() {
  const picker = document.getElementById('card-picker');
  picker.classList.add('hidden');
  document.getElementById('card-search').value = '';
}

// Render available cards in picker
function renderAvailableCards(searchTerm = '') {
  const container = document.getElementById('available-cards');
  container.innerHTML = '';

  const filteredCards = allCards.filter(card => {
    if (userCards.includes(card.id)) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return card.name.toLowerCase().includes(term) ||
             card.issuer.toLowerCase().includes(term);
    }
    return true;
  });

  filteredCards.forEach(card => {
    const cardEl = document.createElement('div');
    cardEl.className = 'available-card';
    cardEl.dataset.cardId = card.id;

    const topCategories = getTopCategories(card, 3);

    cardEl.innerHTML = `
      <h4>${escapeHtml(card.name)}</h4>
      <p>${escapeHtml(card.issuer)} • $${Number(card.annualFee || 0).toFixed(2)}/year</p>
      <div class="card-categories">
        ${topCategories.map(cat => `<span class="category-badge">${escapeHtml(formatCategoryName(cat.name))}: ${(cat.rate * 100).toFixed(1)}%</span>`).join('')}
      </div>
    `;

    cardEl.addEventListener('click', () => addCard(card.id));
    container.appendChild(cardEl);
  });

  if (filteredCards.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No cards found</p>';
  }
}

// Get top N categories for a card
function getTopCategories(card, n = 3) {
  const categories = [];
  for (const [name, data] of Object.entries(card.categories || {})) {
    categories.push({ name, rate: data.effectiveCashback });
  }
  return categories.sort((a, b) => b.rate - a.rate).slice(0, n);
}

// Add a card
async function addCard(cardId) {
  if (!userCards.includes(cardId)) {
    userCards.push(cardId);
    await saveUserCards();
  }
  hideCardPicker();
  renderUI();
  renderSageWelcome();
}

// Attach event listeners
function attachEventListeners() {
  document.getElementById('add-first-card').addEventListener('click', showCardPicker);
  document.getElementById('add-card-btn').addEventListener('click', showCardPicker);
  document.getElementById('close-picker').addEventListener('click', hideCardPicker);

  document.getElementById('card-search').addEventListener('input', (e) => {
    renderAvailableCards(e.target.value);
  });
}

// Attach tab listeners
function attachTabListeners() {
  const tabBtns = document.querySelectorAll('.tab-btn');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const tab = btn.dataset.tab;

      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      ['cards', 'savings', 'sage'].forEach(tabName => {
        const tabEl = document.getElementById(`${tabName}-tab`);
        if (!tabEl) return;
        tabEl.classList.toggle('hidden', tab !== tabName);
        tabEl.classList.toggle('active', tab === tabName);
      });

      currentTab = tab;
      updateFooterState();

      if (tab === 'savings') {
        await renderSavingsDashboard();
      }

      if (tab === 'sage') {
        renderSageWelcome();
        const input = document.getElementById('sage-input');
        if (input) input.focus();
      }
    });
  });
}

// Render savings dashboard
async function renderSavingsDashboard() {
  const container = document.getElementById('savings-content');

  const stats = await getSavingsStats();
  const bestDecision = await getBestDecisionThisMonth();
  const categoryBreakdown = await getCategoryBreakdown(30);

  if (!stats || stats.monthly === 0) {
    container.innerHTML = `
      <div class="empty-savings">
        <p>No savings tracked yet</p>
        <p class="hint">Start shopping and we'll track your savings!</p>
      </div>
    `;
    return;
  }

  const categoriesHtml = categoryBreakdown.slice(0, 5).map(cat => `
    <div class="category-row">
      <span class="category-name">${escapeHtml(formatCategoryName(cat.category))}</span>
      <span class="category-savings">$${cat.total.toFixed(2)}</span>
    </div>
  `).join('');

  let bestDecisionHtml = '';
  if (bestDecision) {
    const card = allCards.find(c => c.id === bestDecision.cardRecommended);
    const cardName = card ? card.name : 'Unknown Card';
    bestDecisionHtml = `
      <div class="best-decision">
        <div class="best-decision-label">🏆 Best decision this month</div>
        <div class="best-decision-detail">
          ${escapeHtml(cardName)} at ${escapeHtml(bestDecision.merchant)}
          <br>
          <strong>$${bestDecision.estimatedSavings.toFixed(2)}</strong> earned
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="savings-dashboard">
      <div class="savings-total">
        <div class="savings-label">Saved this month</div>
        <div class="savings-amount">$${stats.monthly.toFixed(2)}</div>
        <div class="savings-count">${stats.recommendationCount} smart recommendations</div>
      </div>

      ${bestDecisionHtml}

      <div class="category-breakdown">
        <h3>Breakdown by category</h3>
        ${categoriesHtml || '<p class="hint">No categories yet</p>'}
      </div>

      <div class="all-time-stats">
        <div class="stat-row">
          <span>All-time savings</span>
          <strong>$${stats.allTime.toFixed(2)}</strong>
        </div>
        <div class="stat-row">
          <span>This week</span>
          <strong>$${stats.weekly.toFixed(2)}</strong>
        </div>
        <div class="stat-row">
          <span>Today</span>
          <strong>$${stats.daily.toFixed(2)}</strong>
        </div>
      </div>
    </div>
  `;
}

// Get savings stats
async function getSavingsStats() {
  const stored = await chrome.storage.local.get(SAVINGS_STATS_KEY);
  return stored[SAVINGS_STATS_KEY] || {
    daily: 0,
    weekly: 0,
    monthly: 0,
    allTime: 0,
    recommendationCount: 0,
    topCategories: {},
    mostUsedCard: null
  };
}

// Get best decision this month
async function getBestDecisionThisMonth() {
  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  const log = stored[SAVINGS_LOG_KEY] || [];

  const oneMonthAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const recentEvents = log.filter(e => e.timestamp >= oneMonthAgo);

  if (recentEvents.length === 0) return null;

  return recentEvents.reduce((best, current) => {
    return (current.estimatedSavings > best.estimatedSavings) ? current : best;
  }, recentEvents[0]);
}

// Get category breakdown
async function getCategoryBreakdown(daysAgo = 30) {
  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  const log = stored[SAVINGS_LOG_KEY] || [];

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
    .map(([category, data]) => ({ category, ...data }))
    .sort((a, b) => b.total - a.total);
}

// Format category name
function formatCategoryName(category) {
  const names = {
    groceries: '🛒 Groceries',
    gas: '⛽ Gas',
    dining: '🍽️ Dining',
    drugstore: '💊 Drugstore',
    travel: '✈️ Travel',
    transit: '🚇 Transit',
    streaming: '📺 Streaming',
    entertainment: '🎬 Entertainment',
    recurring: '🔁 Recurring',
    general: '🛍️ General'
  };
  return names[category] || category;
}

// Show affiliate recommendation banner
async function showAffiliateRecommendation() {
  const banner = document.getElementById('affiliate-banner');

  if (userCards.length === 0) {
    banner.classList.add('hidden');
    return;
  }

  const stored = await chrome.storage.local.get(SAVINGS_LOG_KEY);
  const savingsLog = stored[SAVINGS_LOG_KEY] || [];

  if (savingsLog.length < 5) {
    banner.classList.add('hidden');
    return;
  }

  const userCardObjects = getUserCardObjects();
  const recommendation = await analyzeAndRecommend(savingsLog, userCardObjects, allCards);

  if (!recommendation) {
    banner.classList.add('hidden');
    return;
  }

  banner.classList.remove('hidden');
  banner.innerHTML = `
    <div class="affiliate-content">
      <div class="affiliate-header">
        <span class="affiliate-icon">💡</span>
        <span class="affiliate-title">Upgrade Opportunity</span>
        <button class="affiliate-dismiss" id="affiliate-dismiss-btn">×</button>
      </div>
      <div class="affiliate-body">
        <p class="affiliate-message">
          You shop at <strong>${escapeHtml(formatCategoryName(recommendation.category))}</strong>
          ${recommendation.frequency}x/month but earn only
          ${(recommendation.currentRate * 100).toFixed(1)}% back.
        </p>
        <p class="affiliate-card">
          <strong>${escapeHtml(recommendation.recommendedCard.name)}</strong> earns
          ${(recommendation.recommendedRate * 100).toFixed(1)}% back —
          that's <strong>$${recommendation.estimatedMonthlySavings.toFixed(0)}/month more</strong>.
        </p>
        <button class="affiliate-cta" id="affiliate-learn-more" data-card-id="${recommendation.recommendedCard.id}">
          Learn More →
        </button>
      </div>
    </div>
  `;

  await trackAffiliateShown(recommendation.recommendedCard.id);

  document.getElementById('affiliate-dismiss-btn').addEventListener('click', async () => {
    await trackAffiliateDismissed(recommendation.recommendedCard.id);
    banner.classList.add('hidden');
  });

  document.getElementById('affiliate-learn-more').addEventListener('click', async (e) => {
    const cardId = e.target.dataset.cardId;
    await trackAffiliateClicked(cardId);

    const card = allCards.find(c => c.id === cardId);
    if (card) {
      const url = getAffiliateURL(card);
      chrome.tabs.create({ url });
    }
  });
}

// Analyze and recommend (simplified from lib/affiliate.js)
async function analyzeAndRecommend(savingsLog, userCardsList, allCardsList) {
  const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
  const MIN_MONTHLY_SAVINGS_THRESHOLD = 10;
  const AFFILIATE_FREQUENCY_DAYS = 7;

  const oneMonthAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const recentActivity = savingsLog.filter(e => e.timestamp >= oneMonthAgo);

  if (recentActivity.length === 0) return null;

  const categoryFrequency = {};
  recentActivity.forEach(event => {
    categoryFrequency[event.category] = (categoryFrequency[event.category] || 0) + 1;
  });

  const opportunities = [];

  for (const [category, frequency] of Object.entries(categoryFrequency)) {
    if (frequency < 3) continue;

    const userBestCard = getBestCardForCategory(userCardsList, category);
    const userBestRate = userBestCard ? userBestCard.effectiveCashback : 0;

    const availableBestCard = getBestCardForCategory(
      allCardsList.filter(card => !userCardsList.some(uc => uc.id === card.id)),
      category
    );

    if (!availableBestCard) continue;

    const improvementRate = availableBestCard.effectiveCashback - userBestRate;
    if (improvementRate <= 0) continue;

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
      estimatedMonthlySavings
    });
  }

  if (opportunities.length === 0) return null;

  opportunities.sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings);
  const bestOpportunity = opportunities[0];

  const state = await chrome.storage.local.get(AFFILIATE_STATE_KEY);
  const affiliateState = state[AFFILIATE_STATE_KEY] || { lastShown: {} };

  const cardId = bestOpportunity.recommendedCard.id;
  if (affiliateState.lastShown[cardId]) {
    const daysSince = (Date.now() - affiliateState.lastShown[cardId]) / (1000 * 60 * 60 * 24);
    if (daysSince < AFFILIATE_FREQUENCY_DAYS) return null;
  }

  return bestOpportunity;
}

// Get best card for category
function getBestCardForCategory(cards, category) {
  if (!cards || cards.length === 0) return null;

  const ranked = cards.map(card => {
    const categoryData = (card.categories || {})[category];
    const generalData = (card.categories || {}).general;
    const effectiveCashback = categoryData
      ? categoryData.effectiveCashback
      : (generalData ? generalData.effectiveCashback : 0);

    return { ...card, effectiveCashback };
  }).sort((a, b) => {
    if (b.effectiveCashback !== a.effectiveCashback) {
      return b.effectiveCashback - a.effectiveCashback;
    }
    return Number(a.annualFee || 0) - Number(b.annualFee || 0);
  });

  return ranked[0];
}

// Track affiliate shown
async function trackAffiliateShown(cardId) {
  const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
  const state = await chrome.storage.local.get(AFFILIATE_STATE_KEY);
  const affiliateState = state[AFFILIATE_STATE_KEY] || { lastShown: {}, shownCount: {} };

  affiliateState.lastShown[cardId] = Date.now();
  affiliateState.shownCount[cardId] = (affiliateState.shownCount[cardId] || 0) + 1;

  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: affiliateState });
}

// Track affiliate dismissed
async function trackAffiliateDismissed(cardId) {
  const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
  const state = await chrome.storage.local.get(AFFILIATE_STATE_KEY);
  const affiliateState = state[AFFILIATE_STATE_KEY] || { dismissed: {}, dismissedCount: {} };

  affiliateState.dismissed[cardId] = Date.now();
  affiliateState.dismissedCount[cardId] = (affiliateState.dismissedCount[cardId] || 0) + 1;

  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: affiliateState });
}

// Track affiliate clicked
async function trackAffiliateClicked(cardId) {
  const AFFILIATE_STATE_KEY = 'rewardly_affiliate_state';
  const state = await chrome.storage.local.get(AFFILIATE_STATE_KEY);
  const affiliateState = state[AFFILIATE_STATE_KEY] || { clicked: {}, clickedCount: {} };

  affiliateState.clicked[cardId] = Date.now();
  affiliateState.clickedCount[cardId] = (affiliateState.clickedCount[cardId] || 0) + 1;

  await chrome.storage.local.set({ [AFFILIATE_STATE_KEY]: affiliateState });
}

// Get affiliate URL
function getAffiliateURL(card) {
  if (card.applyUrl) return card.applyUrl;
  if (card.affiliateUrl) return card.affiliateUrl;
  const slug = card.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `https://rewardly.ca/cards/${slug}`;
}

// ============================================================================
// Sage UI + local recommendation engine
// ============================================================================

function initializeSage() {
  const form = document.getElementById('sage-form');
  const input = document.getElementById('sage-input');

  if (!form || !input) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return;

    appendSageMessage('user', escapeHtml(query));
    input.value = '';

    const responseHtml = buildSageResponse(query);
    appendSageMessage('assistant', responseHtml);
  });

  renderSageWelcome();
}

function renderSageWelcome() {
  const messages = document.getElementById('sage-messages');
  if (!messages) return;

  messages.innerHTML = '';

  let welcomeHtml = `
    <div class="sage-title">Sage — local card optimizer</div>
    <div class="sage-line">Ask about a category, a merchant, annual fees, or signup bonuses. Everything runs locally from your cached Rewardly data.</div>
    <div class="sage-chip-row">
      <span class="sage-chip">Best card for groceries</span>
      <span class="sage-chip">Compare my gas cards</span>
      <span class="sage-chip">Which card for Uber Eats?</span>
      <span class="sage-chip">Annual fee break-even</span>
      <span class="sage-chip">Best signup bonus</span>
    </div>
  `;

  if (userCards.length === 0) {
    welcomeHtml += '<div class="sage-hint">Add at least one card to get wallet-specific recommendations.</div>';
  }

  appendSageMessage('assistant', welcomeHtml, true);
}

function appendSageMessage(role, html, reset) {
  const messages = document.getElementById('sage-messages');
  if (!messages) return;

  if (reset) {
    messages.innerHTML = '';
  }

  const message = document.createElement('div');
  message.className = `sage-message ${role}`;

  const bubble = document.createElement('div');
  bubble.className = 'sage-bubble';
  bubble.innerHTML = html;

  message.appendChild(bubble);
  messages.appendChild(message);
  scrollSageToBottom();
}

function scrollSageToBottom() {
  const messages = document.getElementById('sage-messages');
  if (!messages) return;
  messages.scrollTop = messages.scrollHeight;
}

function buildSageResponse(query) {
  const normalized = normalizeText(query);
  const category = detectQueryCategory(normalized);
  const merchantMatch = detectMerchantMatch(normalized);
  const resolvedCategory = category || (merchantMatch ? merchantMatch.category : null);
  const compareIntent = /\b(compare|which card|rank|ranking)\b/.test(normalized);
  const bonusIntent = /\b(sign ?up bonus|signup bonus|welcome bonus|bonus|bonuses)\b/.test(normalized);
  const feeIntent = /\b(annual fee|annual fees|fee|fees)\b/.test(normalized);
  const overallBestIntent = /\bbest card\b|\bmy best\b|\boverall best\b/.test(normalized) && !resolvedCategory;

  if (feeIntent) {
    return buildAnnualFeeResponse();
  }

  if (bonusIntent) {
    return buildSignupBonusResponse();
  }

  if (overallBestIntent) {
    return buildOverallBestCardResponse();
  }

  if (compareIntent) {
    if (!resolvedCategory) {
      return buildFallbackResponse('Tell me what to compare — groceries, gas, dining, or a merchant like Loblaws or Shell.');
    }
    return buildComparisonResponse(resolvedCategory, merchantMatch);
  }

  if (resolvedCategory) {
    return buildBestCardCategoryResponse(resolvedCategory, merchantMatch);
  }

  if (userCards.length === 0) {
    return buildFallbackResponse('Add at least one card first, then ask about groceries, gas, dining, fees, or a merchant name.');
  }

  return buildFallbackResponse('Try asking about a category (groceries, gas, dining) or a merchant name.');
}

function buildBestCardCategoryResponse(category, merchantMatch) {
  const userCardObjects = getUserCardObjects();
  if (userCardObjects.length === 0) {
    return buildFallbackResponse('Add at least one card first so Sage can recommend the best one from your wallet.');
  }

  const best = getBestCategoryRecommendation(userCardObjects, category, SAGE_SAMPLE_AMOUNT);
  if (!best) {
    return buildFallbackResponse(`I couldn't find a strong ${escapeHtml(formatCategoryName(category))} recommendation in your wallet.`);
  }

  const targetLabel = merchantMatch ? `$${SAGE_SAMPLE_AMOUNT} at ${merchantMatch.name}` : `$${SAGE_SAMPLE_AMOUNT} ${formatCategoryName(category).replace(/^[^ ]+\s/, '').toLowerCase()}`;

  return `
    <div class="sage-title">Best ${merchantMatch ? 'card for ' + escapeHtml(merchantMatch.name) : 'card for ' + escapeHtml(formatCategoryName(category))}</div>
    <div class="sage-line">${formatMathBreakdown(best, targetLabel)}</div>
    <div class="sage-hint">${escapeHtml(best.card.name)} comes out ahead among your saved cards.</div>
  `;
}

function buildComparisonResponse(category, merchantMatch) {
  const recommendations = rankUserCardsForCategory(category, SAGE_SAMPLE_AMOUNT);
  if (recommendations.length === 0) {
    return buildFallbackResponse('Add at least one card first so Sage can compare your wallet.');
  }

  const targetLabel = merchantMatch ? `$${SAGE_SAMPLE_AMOUNT} at ${merchantMatch.name}` : `$${SAGE_SAMPLE_AMOUNT} ${formatCategoryName(category).replace(/^[^ ]+\s/, '').toLowerCase()}`;
  const items = recommendations.map((result, index) => `
    <li>
      <strong>#${index + 1} ${escapeHtml(result.card.name)}</strong><br>
      ${formatMathBreakdown(result, targetLabel)}
    </li>
  `).join('');

  return `
    <div class="sage-title">Ranked for ${merchantMatch ? escapeHtml(merchantMatch.name) : escapeHtml(formatCategoryName(category))}</div>
    <ol class="sage-list">${items}</ol>
  `;
}

function buildOverallBestCardResponse() {
  const userCardObjects = getUserCardObjects();
  if (userCardObjects.length === 0) {
    return buildFallbackResponse('Add at least one card first so Sage can evaluate your wallet.');
  }

  const categories = getRelevantCategories(userCardObjects);
  const winners = categories.map(category => ({
    category,
    result: getBestCategoryRecommendation(userCardObjects, category, SAGE_SAMPLE_AMOUNT)
  })).filter(item => item.result);

  if (winners.length === 0) {
    return buildFallbackResponse('I could not determine an overall best card from your saved wallet.');
  }

  winners.sort((a, b) => {
    if (b.result.effectivePct !== a.result.effectivePct) return b.result.effectivePct - a.result.effectivePct;
    if (b.result.cadValue !== a.result.cadValue) return b.result.cadValue - a.result.cadValue;
    return Number(a.result.card.annualFee || 0) - Number(b.result.card.annualFee || 0);
  });

  const top = winners[0];
  const runnersUp = winners.slice(1, 4).map(item => `
    <li><strong>${escapeHtml(formatCategoryName(item.category))}:</strong> ${escapeHtml(item.result.card.name)} at ${formatPercent(item.result.effectivePct)} back</li>
  `).join('');

  return `
    <div class="sage-title">Overall best card in your wallet</div>
    <div class="sage-line">${escapeHtml(top.result.card.name)} is your strongest play in <strong>${escapeHtml(formatCategoryName(top.category))}</strong> — ${formatMathBreakdown(top.result, `$${SAGE_SAMPLE_AMOUNT} ${formatCategoryName(top.category).replace(/^[^ ]+\s/, '').toLowerCase()}`)}</div>
    ${runnersUp ? `<ul class="sage-list">${runnersUp}</ul>` : ''}
  `;
}

function buildAnnualFeeResponse() {
  const userCardObjects = getUserCardObjects();
  if (userCardObjects.length === 0) {
    return buildFallbackResponse('Add your cards first and I’ll calculate each annual fee break-even point.');
  }

  const feeCards = userCardObjects
    .map(card => ({ card, best: getBestCategoryForCardResult(card, SAGE_SAMPLE_AMOUNT) }))
    .sort((a, b) => Number(b.card.annualFee || 0) - Number(a.card.annualFee || 0));

  const items = feeCards.map(({ card, best }) => {
    const fee = Number(card.annualFee || 0);
    if (!fee) {
      return `<li><strong>${escapeHtml(card.name)}</strong><br>No annual fee.</li>`;
    }

    if (!best || !best.effectivePct) {
      return `<li><strong>${escapeHtml(card.name)}</strong><br>$${fee.toFixed(2)}/year. Break-even unavailable.</li>`;
    }

    const annualSpend = fee / (best.effectivePct / 100);
    const monthlySpend = annualSpend / 12;

    return `
      <li>
        <strong>${escapeHtml(card.name)}</strong><br>
        $${fee.toFixed(2)}/year. Break-even at about <strong>$${annualSpend.toFixed(0)}/year</strong>
        (${monthlySpend.toFixed(0)}/month) in ${escapeHtml(formatCategoryName(best.category))} at ${formatPercent(best.effectivePct)} back.
      </li>
    `;
  }).join('');

  return `
    <div class="sage-title">Annual fee break-even</div>
    <ul class="sage-list">${items}</ul>
  `;
}

function buildSignupBonusResponse() {
  const userCardIds = new Set(userCards);
  const opportunities = allCards
    .filter(card => !userCardIds.has(card.id))
    .map(card => ({ card, bonus: getSignupBonusDetails(card) }))
    .filter(item => item.bonus)
    .sort((a, b) => (b.bonus.valueCad || b.bonus.rankScore || 0) - (a.bonus.valueCad || a.bonus.rankScore || 0))
    .slice(0, 5);

  if (opportunities.length === 0) {
    return buildFallbackResponse('I couldn’t find any signup bonus candidates outside your current wallet.');
  }

  const items = opportunities.map(({ card, bonus }) => {
    const spendText = bonus.spendRequirement
      ? ` • spend $${Number(bonus.spendRequirement).toLocaleString()}`
      : '';
    const timeframeText = bonus.timeframeLabel
      ? ` in ${escapeHtml(bonus.timeframeLabel)}`
      : '';
    const valueText = bonus.valueCad
      ? ` • est. ${formatCurrency(bonus.valueCad)} value`
      : '';

    return `
      <li>
        <strong>${escapeHtml(card.name)}</strong><br>
        ${escapeHtml(bonus.label)}${spendText}${timeframeText}${valueText}
      </li>
    `;
  }).join('');

  return `
    <div class="sage-title">Best signup bonuses you don’t have yet</div>
    <ul class="sage-list">${items}</ul>
    <div class="sage-hint">Ranking uses the cached bonus data available in the extension.</div>
  `;
}

function buildFallbackResponse(message) {
  return `
    <div class="sage-title">Try this instead</div>
    <div class="sage-line">${escapeHtml(message || 'Try asking about a category (groceries, gas, dining) or a merchant name.')}</div>
    <div class="sage-hint">Examples: “Best card for groceries”, “Compare my gas cards”, “Which card for Shell?”, “Annual fee”, “Signup bonus”.</div>
  `;
}

function getUserCardObjects() {
  return userCards
    .map(cardId => allCards.find(card => card.id === cardId))
    .filter(Boolean);
}

function detectQueryCategory(normalizedQuery) {
  const groups = {
    groceries: ['groceries', 'grocery', 'loblaws', 'metro', 'sobeys', 'superstore', 'costco'],
    gas: ['gas', 'fuel', 'petro', 'shell', 'esso', 'chevron'],
    dining: ['dining', 'restaurant', 'restaurants', 'uber eats', 'ubereats', 'doordash', 'skip the dishes', 'skipthedishes']
  };

  for (const [category, keywords] of Object.entries(groups)) {
    if (keywords.some(keyword => normalizedQuery.includes(normalizeText(keyword)))) {
      return category;
    }
  }

  return null;
}

function detectMerchantMatch(normalizedQuery) {
  if (!normalizedQuery || !merchantEntries.length) return null;

  for (const merchant of merchantEntries) {
    if (!merchant.normalizedName && !merchant.normalizedDomain) continue;
    if (
      (merchant.normalizedName && normalizedQuery.includes(merchant.normalizedName)) ||
      (merchant.normalizedDomain && normalizedQuery.includes(merchant.normalizedDomain))
    ) {
      return {
        name: merchant.name,
        category: merchant.category,
        subcategory: merchant.subcategory,
        domain: merchant.domain
      };
    }
  }

  return null;
}

function getRelevantCategories(cards) {
  const categorySet = new Set(DEFAULT_SAGE_CATEGORIES);
  cards.forEach(card => {
    Object.keys(card.categories || {}).forEach(category => categorySet.add(category));
    (card.categoryRewards || []).forEach(reward => categorySet.add(reward.category));
  });
  return Array.from(categorySet);
}

function getBestCategoryRecommendation(cards, category, amount) {
  const ranked = rankCardObjectsForCategory(cards, category, amount);
  return ranked[0] || null;
}

function rankUserCardsForCategory(category, amount) {
  return rankCardObjectsForCategory(getUserCardObjects(), category, amount);
}

function rankCardObjectsForCategory(cards, category, amount) {
  return (cards || [])
    .map(card => calculateCardReturn(card, category, amount))
    .filter(Boolean)
    .sort((a, b) => {
      if (b.cadValue !== a.cadValue) return b.cadValue - a.cadValue;
      return Number(a.card.annualFee || 0) - Number(b.card.annualFee || 0);
    });
}

function calculateCardReturn(card, category, amount) {
  if (!card) return null;

  const normalizedCard = normalizeCardsForSage([card])[0];
  const rewardType = normalizedCard.rewardType || inferRewardType(normalizedCard);
  const multiplier = typeof getApplicableMultiplier === 'function'
    ? getApplicableMultiplier(normalizedCard, category)
    : getLegacyMultiplier(normalizedCard, category);
  const pointsEarned = amount * multiplier;
  const cadValue = typeof pointsToCad === 'function'
    ? pointsToCad(pointsEarned, normalizedCard)
    : fallbackPointsToCad(pointsEarned, normalizedCard);
  const effectivePct = typeof calculateEffectiveCashback === 'function'
    ? calculateEffectiveCashback(normalizedCard, category)
    : fallbackEffectiveCashback(normalizedCard, category);

  return {
    card: normalizedCard,
    category,
    rewardType,
    multiplier,
    pointsEarned,
    cadValue,
    effectivePct
  };
}

function getBestCategoryForCardResult(card, amount) {
  const categories = Object.keys(card.categories || {});
  const results = categories.map(category => calculateCardReturn(card, category, amount)).filter(Boolean);
  results.sort((a, b) => {
    if (b.effectivePct !== a.effectivePct) return b.effectivePct - a.effectivePct;
    return b.cadValue - a.cadValue;
  });
  return results[0] || null;
}

function getLegacyMultiplier(card, category) {
  const categories = card.categories || {};
  if (categories[category] && categories[category].multiplier != null) return categories[category].multiplier;
  if (categories.general && categories.general.multiplier != null) return categories.general.multiplier;
  return Number(card.baseRewardRate || 0);
}

function fallbackPointsToCad(points, card) {
  if ((card.rewardType || inferRewardType(card)) === 'cashback') {
    return points / 100;
  }
  const valuation = card.optimalRateCents || card.pointValuation || 1;
  return points * (valuation / 100);
}

function fallbackEffectiveCashback(card, category) {
  const multiplier = getLegacyMultiplier(card, category);
  if ((card.rewardType || inferRewardType(card)) === 'cashback') {
    return multiplier;
  }
  const valuation = card.optimalRateCents || card.pointValuation || 1;
  return multiplier * (valuation / 100) * 100;
}

function formatMathBreakdown(result, targetLabel) {
  const card = result.card;
  const rewardType = card.rewardType || inferRewardType(card);
  const cleanTarget = escapeHtml(targetLabel || `$${SAGE_SAMPLE_AMOUNT}`);

  if (rewardType === 'cashback') {
    return `${escapeHtml(card.name)}: ${formatPercent(result.multiplier)} cashback. On ${cleanTarget} = <strong>${formatCurrency(result.cadValue)}</strong> earned.`;
  }

  const valuation = card.optimalRateCents || card.pointValuation || 1;
  return `${escapeHtml(card.name)}: ${formatMultiplier(result.multiplier)} × ${valuation.toFixed(1)}¢ = ${formatPercent(result.effectivePct)} back. On ${cleanTarget} = <strong>${formatCurrency(result.cadValue)}</strong> earned.`;
}

function formatMultiplier(value) {
  return `${Number(value).toFixed(value % 1 === 0 ? 0 : 1)}x`;
}

function formatPercent(value) {
  return `${Number(value).toFixed(value % 1 === 0 ? 0 : 1)}%`;
}

function formatCurrency(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function getSignupBonusDetails(card) {
  if (card.signupBonus && typeof card.signupBonus === 'object') {
    const bonus = card.signupBonus;
    let valueCad = 0;

    if (bonus.currency === 'cashback') {
      valueCad = Number(bonus.amount || 0) / 100;
    } else if (typeof pointsToCad === 'function') {
      valueCad = pointsToCad(Number(bonus.amount || 0), card);
    } else {
      valueCad = fallbackPointsToCad(Number(bonus.amount || 0), card);
    }

    return {
      label: formatStructuredBonusLabel(bonus),
      spendRequirement: bonus.spendRequirement || card.signupSpendRequired || 0,
      timeframeLabel: bonus.timeframeDays ? `${bonus.timeframeDays} days` : (card.signupTimeframe || ''),
      valueCad,
      rankScore: valueCad || Number(bonus.amount || 0)
    };
  }

  if (card.signupBonusText) {
    const parsedNumber = parseNumericValue(card.signupBonusText);
    return {
      label: card.signupBonusText,
      spendRequirement: card.signupSpendRequired || 0,
      timeframeLabel: card.signupTimeframe || '',
      valueCad: card.signupBonusText.includes('$') ? parsedNumber : 0,
      rankScore: parsedNumber || 0
    };
  }

  return null;
}

function formatStructuredBonusLabel(bonus) {
  const amount = Number(bonus.amount || 0);
  if (bonus.currency === 'cashback') {
    return `${formatCurrency(amount / 100)} cashback`;
  }
  if (bonus.currency === 'miles') {
    return `${amount.toLocaleString()} miles`;
  }
  return `${amount.toLocaleString()} points`;
}

function parseNumericValue(text) {
  const match = String(text || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
