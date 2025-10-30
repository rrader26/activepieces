#!/bin/bash

# Activepieces Upgrade Script
# Safely upgrades Activepieces while preserving custom features

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if we're in a git repository
check_git_repo() {
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        print_error "Not in a git repository"
        exit 1
    fi
}

# Function to check if upstream is configured
check_upstream() {
    if ! git remote get-url upstream > /dev/null 2>&1; then
        print_error "Upstream remote not configured. Please run: git remote add upstream https://github.com/activepieces/activepieces.git"
        exit 1
    fi
}

# Function to create backup branch
create_backup() {
    local backup_name="backup-$(date +%Y%m%d-%H%M%S)"
    print_status "Creating backup branch: $backup_name"
    
    git checkout -b "$backup_name"
    git push -u origin "$backup_name"
    print_success "Backup created: $backup_name"
    
    # Return to custom-features branch
    git checkout custom-features
}

# Function to upgrade Activepieces
upgrade_activepieces() {
    local target_version="$1"
    
    check_git_repo
    check_upstream
    
    print_status "Starting Activepieces upgrade process..."
    
    # Create backup
    create_backup
    
    # Stash any uncommitted changes
    if ! git diff --quiet; then
        print_warning "Stashing uncommitted changes"
        git stash push -m "WIP: before Activepieces upgrade"
    fi
    
    # Update from upstream
    print_status "Fetching latest changes from upstream..."
    git fetch upstream
    
    if [ -n "$target_version" ]; then
        print_status "Checking out specific version: $target_version"
        git checkout "v$target_version"
    else
        print_status "Checking out latest main branch"
        git checkout upstream/main
    fi
    
    # Create new main branch from upstream
    git checkout -B main
    print_success "Updated main branch from upstream"
    
    # Rebase custom features on new main
    print_status "Rebasing custom features on updated main..."
    git checkout custom-features
    git rebase main
    
    # Handle any conflicts
    if ! git rebase --continue 2>/dev/null; then
        print_warning "Rebase conflicts detected. Please resolve them manually:"
        print_warning "1. Fix conflicts in the files shown above"
        print_warning "2. Run: git add <resolved-files>"
        print_warning "3. Run: git rebase --continue"
        print_warning "4. Repeat until rebase is complete"
        exit 1
    fi
    
    print_success "Custom features successfully rebased on updated main"
    
    # Restore stashed changes if any
    if git stash list | grep -q "WIP: before Activepieces upgrade"; then
        print_status "Restoring stashed changes..."
        git stash pop
    fi
    
    # Update package.json versions if needed
    if [ -f "package.json" ]; then
        print_status "Updating package.json version..."
        # This would need to be customized based on your versioning strategy
        print_warning "Please manually update package.json version if needed"
    fi
    
    print_success "Activepieces upgrade completed successfully!"
    print_status "Next steps:"
    echo "1. Test the application: npm run dev"
    echo "2. Run tests: npm test"
    echo "3. Commit any necessary fixes: git ckpt 'fixes after upgrade'"
    echo "4. Push changes: git push"
}

# Function to show upgrade status
show_upgrade_status() {
    check_git_repo
    check_upstream
    
    print_status "Current upgrade status:"
    echo ""
    
    # Show current branches
    echo -e "${BLUE}Current branches:${NC}"
    git branch -v
    
    echo ""
    
    # Show upstream status
    echo -e "${BLUE}Upstream status:${NC}"
    git fetch upstream --dry-run 2>/dev/null || git fetch upstream
    git log --oneline main..upstream/main 2>/dev/null | head -5 || echo "Up to date with upstream"
    
    echo ""
    
    # Show custom features status
    echo -e "${BLUE}Custom features status:${NC}"
    git log --oneline custom-features..main 2>/dev/null | head -5 || echo "Custom features up to date with main"
    
    echo ""
    
    # Show uncommitted changes
    echo -e "${BLUE}Uncommitted changes:${NC}"
    git status --short
}

# Main command handling
case "$1" in
    "upgrade")
        upgrade_activepieces "$2"
        ;;
    "status")
        show_upgrade_status
        ;;
    "backup")
        create_backup
        ;;
    *)
        echo "Activepieces Upgrade Script"
        echo ""
        echo "Usage: $0 <command> [options]"
        echo ""
        echo "Commands:"
        echo "  upgrade [version]  - Upgrade to latest or specific version"
        echo "  status            - Show upgrade status"
        echo "  backup            - Create backup branch"
        echo ""
        echo "Examples:"
        echo "  $0 upgrade        - Upgrade to latest version"
        echo "  $0 upgrade 0.70.8 - Upgrade to specific version"
        echo "  $0 status         - Show current status"
        echo ""
        echo "Prerequisites:"
        echo "  - Upstream remote configured: git remote add upstream https://github.com/activepieces/activepieces.git"
        echo "  - Custom features in 'custom-features' branch"
        echo "  - Main branch tracking upstream"
        ;;
esac
