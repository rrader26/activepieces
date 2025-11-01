#!/bin/bash

# Flow Marketplace - Activepieces Upgrade Script
# This script upgrades Activepieces while preserving marketplace features

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ACTIVEPIECES_REPO="https://github.com/activepieces/activepieces.git"
BACKUP_BRANCH="backup-$(date +%Y%m%d-%H%M%S)"
UPGRADE_BRANCH="upgrade-activepieces-$(date +%Y%m%d-%H%M%S)"

echo -e "${BLUE}🔄 Flow Marketplace - Activepieces Upgrade Script${NC}"
echo "=================================================="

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

print_info "Starting Activepieces upgrade process..."

# Step 1: Create backup
print_info "Creating backup branch..."
git checkout -b "$BACKUP_BRANCH"
git push origin "$BACKUP_BRANCH"
print_status "Backup created: $BACKUP_BRANCH"

# Step 2: Create upgrade branch
print_info "Creating upgrade branch..."
git checkout main
git checkout -b "$UPGRADE_BRANCH"
print_status "Upgrade branch created: $UPGRADE_BRANCH"

# Step 3: Add upstream remote if not exists
if ! git remote | grep -q "upstream"; then
    print_info "Adding upstream remote..."
    git remote add upstream "$ACTIVEPIECES_REPO"
    print_status "Upstream remote added"
fi

# Step 4: Fetch latest changes
print_info "Fetching latest changes from upstream..."
git fetch upstream
print_status "Latest changes fetched"

# Step 5: Merge Activepieces changes
print_info "Merging Activepieces changes..."
if git merge upstream/main --no-edit; then
    print_status "Activepieces changes merged successfully"
else
    print_warning "Merge conflicts detected. Please resolve manually:"
    echo "Conflicted files:"
    git status --porcelain | grep "^UU\|^AA\|^DD"
    echo ""
    echo "After resolving conflicts, run:"
    echo "  git add ."
    echo "  git commit -m 'Resolve merge conflicts'"
    echo "  ./scripts/upgrade-activepieces.sh --continue"
    exit 1
fi

# Step 6: Install dependencies
print_info "Installing dependencies..."
cd packages/activepieces
npm install
cd ../..
print_status "Dependencies installed"

# Step 7: Run tests
print_info "Running tests..."
if npm test; then
    print_status "All tests passed"
else
    print_warning "Some tests failed. Please review and fix before continuing."
    echo "You can continue with: ./scripts/upgrade-activepieces.sh --force"
    exit 1
fi

# Step 8: Build packages
print_info "Building packages..."
if npm run build; then
    print_status "Build successful"
else
    print_error "Build failed. Please fix build issues before continuing."
    exit 1
fi

# Step 9: Test marketplace integration
print_info "Testing marketplace integration..."
if npm run test:integration; then
    print_status "Marketplace integration tests passed"
else
    print_warning "Marketplace integration tests failed. Please review."
    echo "You can continue with: ./scripts/upgrade-activepieces.sh --force"
    exit 1
fi

# Step 10: Merge to main
print_info "Merging to main branch..."
git checkout main
if git merge "$UPGRADE_BRANCH" --no-edit; then
    print_status "Successfully merged to main"
else
    print_error "Failed to merge to main. Please resolve conflicts manually."
    exit 1
fi

# Step 11: Clean up
print_info "Cleaning up..."
git branch -d "$UPGRADE_BRANCH"
print_status "Upgrade branch deleted"

# Step 12: Push changes
print_info "Pushing changes to remote..."
git push origin main
print_status "Changes pushed to remote"

print_status "🎉 Activepieces upgrade completed successfully!"
echo ""
echo "Summary:"
echo "- Backup created: $BACKUP_BRANCH"
echo "- Activepieces upgraded to latest version"
echo "- All tests passed"
echo "- Marketplace integration verified"
echo "- Changes pushed to main branch"
echo ""
echo "Next steps:"
echo "1. Deploy to staging environment"
echo "2. Test in staging"
echo "3. Deploy to production"
echo ""
echo "If you need to rollback:"
echo "git checkout $BACKUP_BRANCH"
echo "git checkout -b rollback-$(date +%Y%m%d)"
echo "git push origin rollback-$(date +%Y%m%d)"





