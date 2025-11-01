#!/bin/bash

# Flow Marketplace - Activepieces Upgrade Compatibility Checker
# This script checks compatibility before upgrading Activepieces

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ACTIVEPIECES_REPO="https://github.com/activepieces/activepieces.git"
CURRENT_VERSION=""
LATEST_VERSION=""

echo -e "${BLUE}🔍 Flow Marketplace - Activepieces Upgrade Compatibility Check${NC}"
echo "=================================================================="

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "packages/activepieces" ]; then
    print_error "Please run this script from the flow-marketplace root directory"
    exit 1
fi

# Get current version
print_info "Checking current Activepieces version..."
CURRENT_VERSION=$(cd packages/activepieces && npm list activepieces --depth=0 2>/dev/null | grep activepieces | cut -d'@' -f2 || echo "unknown")
print_status "Current version: $CURRENT_VERSION"

# Get latest version from upstream
print_info "Fetching latest version from upstream..."
if ! git remote | grep -q "upstream"; then
    git remote add upstream "$ACTIVEPIECES_REPO"
fi

git fetch upstream >/dev/null 2>&1
LATEST_VERSION=$(git describe --tags upstream/main 2>/dev/null | sed 's/^v//' || echo "unknown")
print_status "Latest version: $LATEST_VERSION"

# Check for breaking changes
print_info "Checking for breaking changes..."
BREAKING_CHANGES_FILE="docs/breaking-changes.md"
if [ -f "$BREAKING_CHANGES_FILE" ]; then
    print_warning "Breaking changes detected in documentation"
    echo "Please review: $BREAKING_CHANGES_FILE"
else
    print_status "No documented breaking changes found"
fi

# Check marketplace compatibility
print_info "Checking marketplace compatibility..."

# Check if our custom routes are still compatible
MARKETPLACE_ROUTES=(
    "packages/marketplace/src/routes/auth.ts"
    "packages/marketplace/src/routes/users.ts"
    "packages/marketplace/src/routes/flows.ts"
    "packages/marketplace/src/routes/payments.ts"
    "packages/marketplace/src/routes/analytics.ts"
)

COMPATIBILITY_ISSUES=0

for route in "${MARKETPLACE_ROUTES[@]}"; do
    if [ -f "$route" ]; then
        print_status "✓ $route exists"
    else
        print_warning "⚠ $route missing"
        COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
    fi
done

# Check database schema compatibility
print_info "Checking database schema compatibility..."
if [ -f "packages/marketplace/prisma/schema.prisma" ]; then
    print_status "✓ Database schema exists"
    
    # Check if schema is compatible with current Prisma version
    if cd packages/marketplace && npx prisma validate >/dev/null 2>&1; then
        print_status "✓ Database schema is valid"
    else
        print_warning "⚠ Database schema validation failed"
        COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
    fi
    cd ../..
else
    print_warning "⚠ Database schema missing"
    COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
fi

# Check Activepieces adapter compatibility
print_info "Checking Activepieces adapter compatibility..."
if [ -f "packages/marketplace/src/adapters/activepieces-adapter.ts" ]; then
    print_status "✓ Activepieces adapter exists"
    
    # Check if adapter uses deprecated APIs
    if grep -q "deprecated\|DEPRECATED" packages/marketplace/src/adapters/activepieces-adapter.ts; then
        print_warning "⚠ Adapter contains deprecated API calls"
        COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
    else
        print_status "✓ Adapter appears up-to-date"
    fi
else
    print_warning "⚠ Activepieces adapter missing"
    COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
fi

# Check Docker configuration
print_info "Checking Docker configuration..."
if [ -f "docker-compose.yml" ]; then
    print_status "✓ Docker configuration exists"
    
    # Check if Activepieces service is properly configured
    if grep -q "activepieces-api" docker-compose.yml; then
        print_status "✓ Activepieces service configured"
    else
        print_warning "⚠ Activepieces service not found in Docker config"
        COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
    fi
else
    print_warning "⚠ Docker configuration missing"
    COMPATIBILITY_ISSUES=$((COMPATIBILITY_ISSUES + 1))
fi

# Summary
echo ""
echo "=================================================================="
if [ $COMPATIBILITY_ISSUES -eq 0 ]; then
    print_status "🎉 All compatibility checks passed!"
    echo ""
    echo "You can safely proceed with the upgrade:"
    echo "  ./scripts/upgrade-activepieces.sh"
else
    print_warning "⚠ Found $COMPATIBILITY_ISSUES compatibility issues"
    echo ""
    echo "Please address these issues before upgrading:"
    echo "1. Fix missing files or configurations"
    echo "2. Update deprecated API calls"
    echo "3. Resolve database schema issues"
    echo ""
    echo "After fixing issues, run this check again:"
    echo "  ./scripts/upgrade-check.sh"
fi

echo ""
echo "Current version: $CURRENT_VERSION"
echo "Latest version: $LATEST_VERSION"
echo "Compatibility issues: $COMPATIBILITY_ISSUES"
echo ""

exit $COMPATIBILITY_ISSUES




