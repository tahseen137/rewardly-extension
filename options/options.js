// Rewardly Extension — Settings Page
// Manages user preferences, card selection, and blacklist

let settings = {
  enabled: true,
  checkoutOnly: false,
  blacklist: []
};

let userCards = [];
let allCards = [];

// Initialize on load
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadCards();
  renderUI();
  attachEventListeners();
});

// Load settings from storage
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['rewardly_settings', 'selectedCards'], (result) => {
      if (result.rewardly_settings) {
        settings = { ...settings, ...result.rewardly_settings };
      }
      userCards = result.selectedCards || [];
      console.log('Settings loaded:', settings);
      resolve();
    });
  });
}

// Load all cards from Supabase cache (primary) or bundled data (fallback)
async function loadCards() {
  try {
    const stored = await chrome.storage.local.get('rewardly_cards_cache');
    if (stored.rewardly_cards_cache && stored.rewardly_cards_cache.cards && stored.rewardly_cards_cache.cards.length > 0) {
      allCards = stored.rewardly_cards_cache.cards || [];
      console.log('[Options] Loaded', allCards.length, 'cards from Supabase cache');
    } else {
      // Fallback to bundled data
      console.warn('[Options] Supabase cache empty, using bundled data');
      const response = await fetch(chrome.runtime.getURL('data/cards.json'));
      const data = await response.json();
      allCards = data.cards || [];
      console.log('[Options] Loaded', allCards.length, 'cards from bundled fallback');
    }
  } catch (error) {
    console.error('[Options] Failed to load cards:', error);
    // Try bundled data as last resort
    try {
      const response = await fetch(chrome.runtime.getURL('data/cards.json'));
      const data = await response.json();
      allCards = data.cards || [];
    } catch (fallbackError) {
      console.error('[Options] All card loading methods failed:', fallbackError);
    }
  }
}

// Save settings to storage
async function saveSettings() {
  await chrome.storage.sync.set({ rewardly_settings: settings });
  showSaveStatus('Settings saved ✓');
}

// Render UI
function renderUI() {
  // Set toggle states
  document.getElementById('enabled').checked = settings.enabled;
  document.getElementById('checkoutOnly').checked = settings.checkoutOnly;
  
  // Render user cards
  renderUserCards();
  
  // Render blacklist
  renderBlacklist();
}

// Render user's cards
function renderUserCards() {
  const container = document.getElementById('user-cards-list');
  
  if (userCards.length === 0) {
    container.innerHTML = '<p class="empty-state">No cards selected. Click "Manage Cards" to add.</p>';
    return;
  }
  
  container.innerHTML = userCards.map(cardId => {
    const card = allCards.find(c => c.id === cardId);
    if (!card) return '';
    
    return `
      <div class="card-item">
        <div>
          <div class="card-name">${card.name}</div>
          <div class="card-issuer">${card.issuer}</div>
        </div>
      </div>
    `;
  }).join('');
}

// Render blacklist
function renderBlacklist() {
  const container = document.getElementById('blacklist');
  const emptyState = document.getElementById('blacklist-empty');
  
  if (settings.blacklist.length === 0) {
    emptyState.style.display = 'block';
    // Clear any existing items
    container.querySelectorAll('.blacklist-item').forEach(el => el.remove());
    return;
  }
  
  emptyState.style.display = 'none';
  
  container.innerHTML = settings.blacklist.map((domain, index) => `
    <div class="blacklist-item">
      <span class="blacklist-domain">${domain}</span>
      <button class="blacklist-remove" data-index="${index}" aria-label="Remove ${domain}">×</button>
    </div>
  `).join('');
  
  // Attach remove handlers
  container.querySelectorAll('.blacklist-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      removeBlacklistItem(index);
    });
  });
}

// Remove blacklist item
async function removeBlacklistItem(index) {
  settings.blacklist.splice(index, 1);
  await saveSettings();
  renderBlacklist();
}

// Show save status message
function showSaveStatus(message) {
  const status = document.getElementById('save-status');
  status.textContent = message;
  setTimeout(() => {
    status.textContent = '';
  }, 2000);
}

// Attach event listeners
function attachEventListeners() {
  // Toggle switches
  document.getElementById('enabled').addEventListener('change', async (e) => {
    settings.enabled = e.target.checked;
    await saveSettings();
  });
  
  document.getElementById('checkoutOnly').addEventListener('change', async (e) => {
    settings.checkoutOnly = e.target.checked;
    await saveSettings();
  });
  
  // Manage cards button - open popup
  document.getElementById('manage-cards-btn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    // In a real implementation, this would open a card picker modal
    // For now, user can click extension icon to manage cards
    alert('Click the Rewardly extension icon to manage your cards.');
  });
}
