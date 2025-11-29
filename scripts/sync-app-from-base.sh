#!/bin/bash

# Script to sync updates from the base fork to an app fork
# Usage: ./scripts/sync-app-from-base.sh <app-name> <app-repo-url>

APP_NAME=$1
APP_REPO_URL=$2

if [ -z "$APP_NAME" ] || [ -z "$APP_REPO_URL" ]; then
  echo "Usage: ./scripts/sync-app-from-base.sh <app-name> <app-repo-url>"
  echo "Example: ./scripts/sync-app-from-base.sh my-app-1 https://github.com/rrader26/my-app-1.git"
  exit 1
fi

APP_DIR="../$APP_NAME"

if [ ! -d "$APP_DIR" ]; then
  echo "App directory $APP_DIR does not exist."
  echo "Run ./scripts/create-app-fork.sh first."
  exit 1
fi

cd "$APP_DIR"

echo "Syncing $APP_NAME from base repository..."
echo ""

# Fetch from base fork
echo "Fetching updates from base fork..."
git remote add base-origin https://github.com/rrader26/activepieces.git 2>/dev/null || true
git fetch base-origin

# Fetch from upstream (original ActivePieces)
echo "Fetching updates from upstream..."
git remote add upstream https://github.com/activepieces/activepieces.git 2>/dev/null || true
git fetch upstream

# Check current branch
CURRENT_BRANCH=$(git branch --show-current)

if [ "$CURRENT_BRANCH" = "main" ]; then
  echo "You are on main branch. Switching to app branch..."
  git checkout -b app/$APP_NAME 2>/dev/null || git checkout app/$APP_NAME
fi

# Merge base updates
echo ""
echo "Merging updates from base fork..."
git merge base-origin/main --no-edit || {
  echo "Merge conflicts detected. Please resolve them manually."
  echo "After resolving, run: git add . && git commit"
  exit 1
}

# Push to app repository
echo ""
echo "Pushing updates to app repository..."
git push app-origin HEAD:main || {
  echo "Failed to push. You may need to set up the remote:"
  echo "git remote add app-origin $APP_REPO_URL"
  exit 1
}

echo ""
echo "✓ Successfully synced $APP_NAME"
echo "✓ Updated from base fork and pushed to app repository"

