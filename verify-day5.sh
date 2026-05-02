#!/bin/bash

echo "======================================================"
echo "REWARDLY EXTENSION — DAY 5 VERIFICATION"
echo "======================================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

check_file() {
  if [ -f "$1" ]; then
    echo -e "${GREEN}✓${NC} $1"
    return 0
  else
    echo -e "${RED}✗${NC} $1 (MISSING)"
    return 1
  fi
}

check_dir() {
  if [ -d "$1" ]; then
    echo -e "${GREEN}✓${NC} $1/"
    return 0
  else
    echo -e "${RED}✗${NC} $1/ (MISSING)"
    return 1
  fi
}

echo "📁 File Structure Check"
echo "------------------------"

# Day 5 new files
check_file "data/loyalty.json"
check_file "lib/loyalty.js"
check_dir "onboarding"
check_file "onboarding/onboarding.html"
check_file "onboarding/onboarding.js"
check_file "onboarding/onboarding.css"
check_file "store/description.txt"
check_file "store/short-description.txt"
check_file "store/SUBMISSION-GUIDE.md"
check_file "privacy-policy.html"
check_file "landing/index.html"
check_file "tests/loyalty.test.js"
check_file "tests/integration-final.test.js"
check_file "DAY-5-COMPLETE.md"
check_file "README.md"

echo ""
echo "📊 Data Validation"
echo "------------------------"

# Check loyalty.json
PROGRAMS=$(node -e "const data = require('./data/loyalty.json'); console.log(Object.keys(data.programs).length);")
echo "Loyalty programs: $PROGRAMS (expected: 5)"
if [ "$PROGRAMS" -eq 5 ]; then
  echo -e "${GREEN}✓${NC} Loyalty programs count correct"
else
  echo -e "${RED}✗${NC} Loyalty programs count incorrect"
fi

# Check manifest version
VERSION=$(node -e "const data = require('./manifest.json'); console.log(data.version);")
echo "Extension version: $VERSION (expected: 1.0.0)"
if [ "$VERSION" == "1.0.0" ]; then
  echo -e "${GREEN}✓${NC} Version correct"
else
  echo -e "${RED}✗${NC} Version incorrect"
fi

# Check homepage_url
HOMEPAGE=$(node -e "const data = require('./manifest.json'); console.log(data.homepage_url || 'MISSING');")
echo "Homepage URL: $HOMEPAGE (expected: https://rewardly.ca)"
if [ "$HOMEPAGE" == "https://rewardly.ca" ]; then
  echo -e "${GREEN}✓${NC} Homepage URL correct"
else
  echo -e "${RED}✗${NC} Homepage URL incorrect"
fi

echo ""
echo "🧪 Test Execution"
echo "------------------------"

# Run loyalty tests
echo "Running loyalty.test.js..."
LOYALTY_RESULT=$(node tests/loyalty.test.js 2>&1 | grep -o "[0-9]* passed" | head -1 | grep -o "[0-9]*")
if [ "$LOYALTY_RESULT" -eq 108 ]; then
  echo -e "${GREEN}✓${NC} Loyalty tests: 108/108 passing"
else
  echo -e "${RED}✗${NC} Loyalty tests failed"
fi

# Run final integration test
echo "Running integration-final.test.js..."
INTEGRATION_RESULT=$(node tests/integration-final.test.js 2>&1 | grep -o "Tests passed: [0-9]*" | grep -o "[0-9]*")
if [ "$INTEGRATION_RESULT" -eq 68 ]; then
  echo -e "${GREEN}✓${NC} Final integration: 68/68 passing"
else
  echo -e "${RED}✗${NC} Final integration failed"
fi

echo ""
echo "📝 Content Validation"
echo "------------------------"

# Check description length
DESC_LENGTH=$(wc -c < store/description.txt | tr -d ' ')
echo "Store description: $DESC_LENGTH chars (expected: >500)"
if [ "$DESC_LENGTH" -gt 500 ]; then
  echo -e "${GREEN}✓${NC} Description length correct"
else
  echo -e "${RED}✗${NC} Description too short"
fi

# Check short description length
SHORT_LENGTH=$(wc -c < store/short-description.txt | tr -d ' ')
echo "Short description: $SHORT_LENGTH chars (expected: <=132)"
if [ "$SHORT_LENGTH" -le 132 ]; then
  echo -e "${GREEN}✓${NC} Short description length correct"
else
  echo -e "${RED}✗${NC} Short description too long"
fi

# Check privacy policy
if grep -q "TL;DR" privacy-policy.html; then
  echo -e "${GREEN}✓${NC} Privacy policy has TL;DR"
else
  echo -e "${RED}✗${NC} Privacy policy missing TL;DR"
fi

# Check landing page
if grep -q "Add to Chrome" landing/index.html; then
  echo -e "${GREEN}✓${NC} Landing page has CTA button"
else
  echo -e "${RED}✗${NC} Landing page missing CTA"
fi

echo ""
echo "======================================================"
echo "VERIFICATION COMPLETE"
echo "======================================================"
