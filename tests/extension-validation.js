// Rewardly Extension — Extension Structure Validation
// Ensures all required files exist for Chrome loading

const fs = require('fs');
const path = require('path');

const BASE_PATH = path.join(__dirname, '..');

const requiredFiles = [
  'manifest.json',
  'background/service-worker.js',
  'content/content-script.js',
  'popup/popup.html',
  'popup/popup.js',
  'popup/popup.css',
  'onboarding/onboarding.html',
  'onboarding/onboarding.js',
  'data/cards.json',
  'lib/shared.js',
  'assets/icons/icon-16.png',
  'assets/icons/icon-48.png',
  'assets/icons/icon-128.png'
];

console.log('🔍 Validating Rewardly extension structure...\n');

let allPresent = true;

requiredFiles.forEach(file => {
  const filePath = path.join(BASE_PATH, file);
  const exists = fs.existsSync(filePath);
  
  if (exists) {
    const stats = fs.statSync(filePath);
    console.log(`✅ ${file} (${stats.size} bytes)`);
  } else {
    console.log(`❌ ${file} — MISSING`);
    allPresent = false;
  }
});

console.log('\n' + '='.repeat(50));
if (allPresent) {
  console.log('✅ All required files present!');
  console.log('📦 Extension is ready to load in Chrome.');
  console.log('\nTo load:');
  console.log('1. Open chrome://extensions/');
  console.log('2. Enable "Developer mode"');
  console.log('3. Click "Load unpacked"');
  console.log(`4. Select: ${BASE_PATH}`);
  process.exit(0);
} else {
  console.log('❌ Some required files are missing.');
  process.exit(1);
}
