// Rewardly Extension — Checkout Page Detection
// Day 3: Detects when user is on a checkout/payment page

/**
 * URL patterns that indicate a checkout page
 */
const CHECKOUT_URL_PATTERNS = [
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

/**
 * CSS selectors that indicate payment forms
 */
const PAYMENT_FORM_SELECTORS = [
  'input[name*="card"]',
  'input[name*="cvv"]',
  'input[name*="credit"]',
  'input[autocomplete="cc-number"]',
  'input[autocomplete="cc-exp"]',
  'input[autocomplete="cc-csc"]',
  '[class*="payment"]',
  '[id*="payment"]',
  '[class*="checkout"]',
  '[id*="checkout"]',
  'iframe[src*="stripe"]',
  'iframe[src*="paypal"]',
  'iframe[src*="checkout"]'
];

/**
 * Cart total selectors (common patterns)
 */
const CART_TOTAL_SELECTORS = [
  '[class*="total"]',
  '[id*="total"]',
  '[class*="grand-total"]',
  '[id*="grand-total"]',
  '[class*="order-total"]',
  '[id*="order-total"]',
  '[class*="subtotal"]',
  '[id*="subtotal"]'
];

/**
 * Check if current URL matches checkout patterns
 */
function isCheckoutURL() {
  const url = window.location.href;
  const pathname = window.location.pathname;
  
  return CHECKOUT_URL_PATTERNS.some(pattern => 
    pattern.test(url) || pattern.test(pathname)
  );
}

/**
 * Check if page has payment form elements
 */
function hasPaymentForm() {
  return PAYMENT_FORM_SELECTORS.some(selector => {
    try {
      return document.querySelector(selector) !== null;
    } catch (e) {
      return false;
    }
  });
}

/**
 * Detect if current page is a checkout page
 * Uses both URL patterns and DOM element detection
 */
function isCheckoutPage() {
  return isCheckoutURL() || hasPaymentForm();
}

/**
 * Try to extract cart total from page
 * Returns null if not detectable
 */
function extractCartTotal() {
  for (const selector of CART_TOTAL_SELECTORS) {
    try {
      const elements = document.querySelectorAll(selector);
      
      for (const el of elements) {
        const text = el.textContent || el.innerText || '';
        
        // Look for currency patterns: $XX.XX, XX.XX, $XX
        const matches = text.match(/\$?\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/);
        
        if (matches && matches[1]) {
          // Remove commas and parse
          const amount = parseFloat(matches[1].replace(/,/g, ''));
          
          // Sanity check: total should be between $1 and $100,000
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

/**
 * Get checkout context
 * Returns object with checkout status and cart total if available
 */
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

// Export for use in content script
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    isCheckoutPage,
    isCheckoutURL,
    hasPaymentForm,
    extractCartTotal,
    getCheckoutContext
  };
}
