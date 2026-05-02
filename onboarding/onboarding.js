// Rewardly Extension — Onboarding Logic
// Day 5: 3-step onboarding flow (Welcome → Cards → Loyalty)

const USER_CARDS_KEY = 'rewardly_user_cards';
const USER_LOYALTY_KEY = 'rewardly_user_loyalty';
const CARDS_CACHE_KEY = 'rewardly_cards_cache';

let currentStep = 1;
let allCards = [];
let selectedCards = [];
let selectedLoyalty = [];

const loyaltyPrograms = [
  {
    id: 'pc-optimum',
    name: 'PC Optimum',
    description: 'Loblaws, Shoppers Drug Mart, No Frills, Esso'
  },
  {
    id: 'scene-plus',
    name: 'Scene+',
    description: 'Sobeys, Safeway, Cineplex, Shell'
  },
  {
    id: 'triangle-rewards',
    name: 'Triangle Rewards',
    description: 'Canadian Tire, Sport Chek, Mark\'s'
  },
  {
    id: 'aeroplan',
    name: 'Aeroplan',
    description: 'Air Canada, Star Alliance partners'
  },
  {
    id: 'air-miles',
    name: 'Air Miles',
    description: 'Shell, Sobeys, Staples, RONA'
  }
];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadCards();
  attachEventListeners();
  renderCurrentStep();
});

// Load all cards from Supabase cache (primary) or fetch directly (fallback)
async function loadCards() {
  try {
    // Try Supabase cache first (populated by service worker)
    const stored = await chrome.storage.local.get(CARDS_CACHE_KEY);
    if (stored[CARDS_CACHE_KEY] && stored[CARDS_CACHE_KEY].cards && stored[CARDS_CACHE_KEY].cards.length > 0) {
      allCards = stored[CARDS_CACHE_KEY].cards || [];
      console.log('[Onboarding] Loaded', allCards.length, 'cards from Supabase cache');
      return;
    }
    
    // Cache empty (race condition on first install) — fetch directly from Supabase
    console.log('[Onboarding] Cache empty, fetching directly from Supabase...');
    if (typeof fetchCardsFromSupabase === 'function') {
      const supabaseData = await fetchCardsFromSupabase();
      allCards = supabaseData.cards || [];
      // Save to cache for future use
      await chrome.storage.local.set({ [CARDS_CACHE_KEY]: supabaseData });
      console.log('[Onboarding] Fetched', allCards.length, 'cards from Supabase');
      return;
    }
    
    // Last resort fallback: bundled data (should never happen in production)
    console.warn('[Onboarding] Supabase unavailable, falling back to bundled data');
    const response = await fetch(chrome.runtime.getURL('data/cards.json'));
    const data = await response.json();
    allCards = data.cards || [];
    console.log('[Onboarding] Loaded', allCards.length, 'cards from bundled fallback');
  } catch (error) {
    console.error('[Onboarding] Failed to load cards:', error);
    // Try bundled data as absolute last resort
    try {
      const response = await fetch(chrome.runtime.getURL('data/cards.json'));
      const data = await response.json();
      allCards = data.cards || [];
    } catch (fallbackError) {
      console.error('[Onboarding] All card loading methods failed:', fallbackError);
    }
  }
}

// Attach event listeners
function attachEventListeners() {
  // Step 1
  document.getElementById('btn-step-1').addEventListener('click', () => goToStep(2));
  
  // Step 2
  document.getElementById('btn-back-2').addEventListener('click', () => goToStep(1));
  document.getElementById('btn-step-2').addEventListener('click', () => {
    if (selectedCards.length === 0) {
      alert('Please select at least one credit card');
      return;
    }
    goToStep(3);
  });
  
  document.getElementById('card-search').addEventListener('input', (e) => {
    renderCardSelection(e.target.value);
  });
  
  // Step 3
  document.getElementById('btn-back-3').addEventListener('click', () => goToStep(2));
  document.getElementById('btn-finish').addEventListener('click', finishOnboarding);
  document.getElementById('btn-skip').addEventListener('click', finishOnboarding);
  
  // Complete
  document.getElementById('btn-close').addEventListener('click', () => {
    window.close();
  });
}

// Go to specific step
function goToStep(step) {
  currentStep = step;
  renderCurrentStep();
}

// Render current step
function renderCurrentStep() {
  // Hide all steps
  document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.progress-step').forEach(el => {
    el.classList.remove('active', 'completed');
  });
  
  // Show current step
  document.getElementById(`step-${currentStep}`).classList.add('active');
  
  // Update progress bar
  for (let i = 1; i <= 3; i++) {
    const stepEl = document.querySelector(`.progress-step[data-step="${i}"]`);
    if (i < currentStep) {
      stepEl.classList.add('completed');
    } else if (i === currentStep) {
      stepEl.classList.add('active');
    }
  }
  
  // Render content for current step
  if (currentStep === 2) {
    renderCardSelection();
  } else if (currentStep === 3) {
    renderLoyaltySelection();
  }
}

// Render card selection (Step 2)
function renderCardSelection(searchTerm = '') {
  const container = document.getElementById('card-selection');
  container.innerHTML = '';
  
  const filteredCards = allCards.filter(card => {
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return card.name.toLowerCase().includes(term) ||
             card.issuer.toLowerCase().includes(term);
    }
    return true;
  });
  
  filteredCards.forEach(card => {
    const cardEl = document.createElement('div');
    cardEl.className = 'card-option';
    if (selectedCards.includes(card.id)) {
      cardEl.classList.add('selected');
    }
    
    // Get best category
    const bestCategory = getBestCategory(card);
    
    cardEl.innerHTML = `
      <h4>${card.name}</h4>
      <p>${card.issuer} • $${card.annualFee}/yr</p>
      ${bestCategory ? `<span class="card-best">${bestCategory.name}: ${(bestCategory.rate * 100).toFixed(1)}%</span>` : ''}
    `;
    
    cardEl.addEventListener('click', () => toggleCard(card.id));
    container.appendChild(cardEl);
  });
  
  updateSelectedCount();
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

// Toggle card selection
function toggleCard(cardId) {
  const index = selectedCards.indexOf(cardId);
  if (index === -1) {
    selectedCards.push(cardId);
  } else {
    selectedCards.splice(index, 1);
  }
  renderCardSelection(document.getElementById('card-search').value);
}

// Update selected count display
function updateSelectedCount() {
  const count = selectedCards.length;
  const countEl = document.getElementById('selected-count');
  countEl.textContent = `${count} card${count !== 1 ? 's' : ''} selected`;
}

// Render loyalty selection (Step 3)
function renderLoyaltySelection() {
  const container = document.getElementById('loyalty-selection');
  container.innerHTML = '';
  
  loyaltyPrograms.forEach(program => {
    const programEl = document.createElement('div');
    programEl.className = 'loyalty-option';
    if (selectedLoyalty.includes(program.id)) {
      programEl.classList.add('selected');
    }
    
    programEl.innerHTML = `
      <div class="loyalty-checkbox"></div>
      <div class="loyalty-info">
        <h4>${program.name}</h4>
        <p>${program.description}</p>
      </div>
    `;
    
    programEl.addEventListener('click', () => toggleLoyalty(program.id));
    container.appendChild(programEl);
  });
  
  updateLoyaltySelectedCount();
}

// Toggle loyalty program selection
function toggleLoyalty(programId) {
  const index = selectedLoyalty.indexOf(programId);
  if (index === -1) {
    selectedLoyalty.push(programId);
  } else {
    selectedLoyalty.splice(index, 1);
  }
  renderLoyaltySelection();
}

// Update loyalty selected count
function updateLoyaltySelectedCount() {
  const count = selectedLoyalty.length;
  const countEl = document.getElementById('loyalty-selected-count');
  countEl.textContent = `${count} program${count !== 1 ? 's' : ''} selected`;
}

// Finish onboarding
async function finishOnboarding() {
  // Save selected cards
  await chrome.storage.sync.set({
    [USER_CARDS_KEY]: selectedCards,
    [USER_LOYALTY_KEY]: selectedLoyalty
  });
  
  // Track completion
  chrome.runtime.sendMessage({
    action: 'trackAnalytics',
    event: 'onboarding_completed',
    properties: {
      cardsSelected: selectedCards.length,
      loyaltySelected: selectedLoyalty.length
    }
  });
  
  // Show completion screen
  document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
  document.getElementById('step-complete').classList.add('active');
  document.querySelector('.progress-bar').style.display = 'none';
}
