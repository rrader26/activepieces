#!/bin/bash

# Script to migrate your code to a new private repository
# Usage: ./scripts/migrate-to-private-repo.sh <new-private-repo-url>

NEW_PRIVATE_REPO=$1

if [ -z "$NEW_PRIVATE_REPO" ]; then
  echo "❌ Error: Missing repository URL"
  echo ""
  echo "Usage: ./scripts/migrate-to-private-repo.sh <new-private-repo-url>"
  echo ""
  echo "Example:"
  echo "  ./scripts/migrate-to-private-repo.sh https://github.com/rrader26/activepieces-private.git"
  echo ""
  echo ""
  echo "📋 Steps to create a new private repository:"
  echo "  1. Go to: https://github.com/new"
  echo "  2. Repository name: (e.g., 'activepieces-private')"
  echo "  3. Set to PRIVATE (not Public)"
  echo "  4. DO NOT initialize with README, .gitignore, or license"
  echo "  5. Click 'Create repository'"
  echo "  6. Copy the repository URL and run this script again"
  exit 1
fi

echo "========================================="
echo "  Migrate to Private Repository"
echo "========================================="
echo ""
echo "Current origin: $(git remote get-url origin)"
echo "New private repo: $NEW_PRIVATE_REPO"
echo ""
read -p "Continue with migration? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 1
fi

# Backup current origin
CURRENT_ORIGIN=$(git remote get-url origin)
echo ""
echo "📦 Step 1: Backing up current origin as 'public-fork'..."
git remote add public-fork "$CURRENT_ORIGIN" 2>/dev/null || git remote set-url public-fork "$CURRENT_ORIGIN"
echo "   ✓ Old origin saved as 'public-fork'"

# Add new private repo as remote
echo ""
echo "📦 Step 2: Adding new private repository..."
git remote add private "$NEW_PRIVATE_REPO" 2>/dev/null || {
  echo "   ⚠️  Remote 'private' already exists, updating..."
  git remote set-url private "$NEW_PRIVATE_REPO"
}
echo "   ✓ Added private repository"

# Push main branch
echo ""
echo "📦 Step 3: Pushing main branch..."
if git push -u private main; then
  echo "   ✓ Main branch pushed successfully"
else
  echo "   ❌ Failed to push main branch"
  echo ""
  echo "   Make sure:"
  echo "   1. The repository exists on GitHub: $NEW_PRIVATE_REPO"
  echo "   2. It's set to Private"
  echo "   3. You have push access"
  echo ""
  echo "   You can try pushing manually:"
  echo "   git push -u private main"
  exit 1
fi

# Push all other branches
echo ""
echo "📦 Step 4: Pushing all other branches..."
git push private --all 2>/dev/null && echo "   ✓ All branches pushed" || echo "   ⚠️  Some branches may have failed (this is okay)"

# Push tags
echo ""
echo "📦 Step 5: Pushing tags..."
git push private --tags 2>/dev/null && echo "   ✓ Tags pushed" || echo "   ⚠️  No tags to push (this is okay)"

# Update origin to point to private repo
echo ""
echo "📦 Step 6: Updating origin to point to private repository..."
git remote set-url origin "$NEW_PRIVATE_REPO"
echo "   ✓ Origin updated"

# Show final status
echo ""
echo "========================================="
echo "  ✅ Migration Complete!"
echo "========================================="
echo ""
echo "Your remotes:"
git remote -v
echo ""
echo "📝 Next steps:"
echo "  1. Verify your code is in the private repo: $NEW_PRIVATE_REPO"
echo "  2. The old public fork is saved as 'public-fork' remote"
echo "  3. You can remove it later with: git remote remove public-fork"
echo ""
echo "⚠️  Important:"
echo "  - Your old public fork will remain public at: $CURRENT_ORIGIN"
echo "  - Consider deleting it or leaving it as a public fork"
echo "  - Your new private repo is now your main repository"
echo ""
