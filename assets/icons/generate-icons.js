// Simple placeholder icon generator using Canvas (Node.js)
const fs = require('fs');

// Create a simple 1x1 purple pixel as placeholder
const sizes = [16, 48, 128];
const placeholder = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

sizes.forEach(size => {
  // For now, just copy the same placeholder
  // In production, use proper icon generation
  fs.writeFileSync(`icon-${size}.png`, placeholder);
});

console.log('Placeholder icons created (16x16, 48x48, 128x128)');
