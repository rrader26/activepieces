#!/bin/bash

# Git Workflow Scripts for Activepieces Custom Features
# This script provides commands for managing custom features alongside Activepieces updates

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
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
        print_warning "Upstream remote not configured. Setting up..."
        git remote add upstream https://github.com/activepieces/activepieces.git
        print_success "Upstream remote added"
    fi
}

# Function to create a new feature branch
new_feature() {
    local feature_name="$1"
    if [ -z "$feature_name" ]; then
        print_error "Please provide a feature name"
        echo "Usage: $0 new-feature <feature-name>"
        exit 1
    fi
    
    check_git_repo
    print_status "Creating new feature branch: feat/$feature_name"
    
    # Stash any uncommitted changes
    if ! git diff --quiet; then
        print_warning "Stashing uncommitted changes"
        git stash push -m "WIP: before creating feature branch"
    fi
    
    # Switch to main and update
    git checkout main
    git pull --rebase
    
    # Create and switch to new feature branch
    git checkout -b "feat/$feature_name"
    print_success "Created and switched to feature branch: feat/$feature_name"
}

# Function to save a checkpoint
checkpoint() {
    local message="$1"
    if [ -z "$message" ]; then
        message="checkpoint $(date +%H:%M:%S)"
    fi
    
    check_git_repo
    print_status "Saving checkpoint: $message"
    
    git add -A
    git commit -m "chore(wip): $message"
    print_success "Checkpoint saved: $message"
}

# Function to save checkpoint and push
checkpoint_push() {
    local message="$1"
    if [ -z "$message" ]; then
        message="checkpoint $(date +%H:%M:%S)"
    fi
    
    checkpoint "$message"
    
    # Push to origin (if it exists) or upstream
    if git remote get-url origin > /dev/null 2>&1; then
        git push
    else
        print_warning "No origin remote found. Pushing to upstream instead."
        git push upstream custom-features
    fi
    print_success "Checkpoint saved and pushed: $message"
}

# Function to update from upstream
update_from_upstream() {
    check_git_repo
    check_upstream
    
    print_status "Updating from Activepieces upstream..."
    
    # Stash any uncommitted changes
    if ! git diff --quiet; then
        print_warning "Stashing uncommitted changes"
        git stash push -m "WIP: before upstream update"
    fi
    
    # Fetch and merge upstream
    git fetch upstream
    git checkout main
    git merge upstream/main
    
    print_success "Updated main branch from upstream"
    
    # Rebase custom features if they exist
    if git show-ref --verify --quiet refs/heads/custom-features; then
        print_status "Rebasing custom-features branch..."
        git checkout custom-features
        git rebase main
        print_success "Custom features rebased on updated main"
    fi
    
    # Restore stashed changes if any
    if git stash list | grep -q "WIP: before upstream update"; then
        print_status "Restoring stashed changes..."
        git stash pop
    fi
}

# Function to merge custom features to main
merge_custom_features() {
    check_git_repo
    
    print_status "Merging custom features to main..."
    
    # Stash any uncommitted changes
    if ! git diff --quiet; then
        print_warning "Stashing uncommitted changes"
        git stash push -m "WIP: before merging custom features"
    fi
    
    git checkout main
    git merge --no-ff custom-features
    print_success "Custom features merged to main"
}

# Function to show custom features status
show_status() {
    check_git_repo
    
    echo -e "${BLUE}=== Custom Features Status ===${NC}"
    git log --oneline --grep="custom\|feat\|fix" -10
    
    echo -e "\n${BLUE}=== Current Branch ===${NC}"
    git branch --show-current
    
    echo -e "\n${BLUE}=== Uncommitted Changes ===${NC}"
    git status --short
    
    echo -e "\n${BLUE}=== Recent Commits ===${NC}"
    git log --oneline -5
}

# Function to setup the workflow
setup_workflow() {
    check_git_repo
    check_upstream
    
    print_status "Setting up git workflow..."
    
    # Create custom-features branch if it doesn't exist
    if ! git show-ref --verify --quiet refs/heads/custom-features; then
        git checkout -b custom-features
        print_success "Created custom-features branch"
    else
        git checkout custom-features
        print_status "Switched to existing custom-features branch"
    fi
    
    # Make script executable
    chmod +x "$0"
    
    print_success "Git workflow setup complete!"
    echo ""
    echo "Available commands:"
    echo "  $0 new-feature <name>  - Create new feature branch"
    echo "  $0 checkpoint [msg]    - Save checkpoint"
    echo "  $0 checkpoint-push [msg] - Save checkpoint and push"
    echo "  $0 update-upstream     - Update from Activepieces"
    echo "  $0 merge-custom        - Merge custom features to main"
    echo "  $0 status             - Show status"
    echo "  $0 setup              - Setup workflow"
}

# Main command handling
case "$1" in
    "new-feature")
        new_feature "$2"
        ;;
    "checkpoint")
        checkpoint "$2"
        ;;
    "checkpoint-push")
        checkpoint_push "$2"
        ;;
    "update-upstream")
        update_from_upstream
        ;;
    "merge-custom")
        merge_custom_features
        ;;
    "status")
        show_status
        ;;
    "setup")
        setup_workflow
        ;;
    *)
        echo "Git Workflow Script for Activepieces Custom Features"
        echo ""
        echo "Usage: $0 <command> [options]"
        echo ""
        echo "Commands:"
        echo "  new-feature <name>  - Create new feature branch"
        echo "  checkpoint [msg]    - Save checkpoint"
        echo "  checkpoint-push [msg] - Save checkpoint and push"
        echo "  update-upstream     - Update from Activepieces"
        echo "  merge-custom        - Merge custom features to main"
        echo "  status             - Show status"
        echo "  setup              - Setup workflow"
        echo ""
        echo "Examples:"
        echo "  $0 new-feature branding-fixes"
        echo "  $0 checkpoint working on API"
        echo "  $0 update-upstream"
        ;;
esac
