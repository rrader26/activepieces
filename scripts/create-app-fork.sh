#!/bin/bash

# Script to create a new app fork from the ActivePieces base
# Usage: ./scripts/create-app-fork.sh <app-name> <repo-url>

APP_NAME=$1
APP_REPO_URL=$2

if [ -z "$APP_NAME" ] || [ -z "$APP_REPO_URL" ]; then
  echo "Usage: ./scripts/create-app-fork.sh <app-name> <repo-url>"
  echo "Example: ./scripts/create-app-fork.sh my-app-1 https://github.com/rrader26/my-app-1.git"
  exit 1
fi

BASE_DIR=$(pwd)
APP_DIR="../$APP_NAME"

echo "Creating app fork: $APP_NAME"
echo "Repository: $APP_REPO_URL"
echo ""

# Create app directory
if [ -d "$APP_DIR" ]; then
  echo "Directory $APP_DIR already exists. Skipping clone."
  cd "$APP_DIR"
else
  echo "Cloning base repository..."
  mkdir -p "$APP_DIR"
  cd "$APP_DIR"
  
  # Clone the base fork
  git clone https://github.com/rrader26/activepieces.git .
  
  # Create app-specific branch
  git checkout -b app/$APP_NAME
  
  # Add app-specific remote
  git remote add app-origin "$APP_REPO_URL"
fi

# Update package.json
if [ -f "package.json" ]; then
  echo "Updating package.json..."
  if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' "s/\"name\": \"activepieces\"/\"name\": \"$APP_NAME\"/" package.json
  else
    # Linux
    sed -i "s/\"name\": \"activepieces\"/\"name\": \"$APP_NAME\"/" package.json
  fi
fi

# Create app-specific README
cat > README_APP.md << EOF
# $APP_NAME

This is a fork of ActivePieces customized for $APP_NAME.

## Base Repository
- Original: https://github.com/activepieces/activepieces
- Base Fork: https://github.com/rrader26/activepieces

## App-Specific Changes
- Custom branding and configuration
- App-specific pieces and integrations

## Setup
\`\`\`bash
npm install
npm run dev
\`\`\`
EOF

# Stage changes
git add .

# Check if there are changes to commit
if ! git diff --staged --quiet; then
  git commit -m "feat: initialize $APP_NAME app"
  echo "Committed changes."
else
  echo "No changes to commit."
fi

# Push to app repository
echo "Pushing to app repository..."
git push app-origin app/$APP_NAME:main || echo "Note: You may need to create the repository on GitHub first."

echo ""
echo "✓ Created app fork: $APP_NAME"
echo "✓ Directory: $APP_DIR"
echo "✓ Repository: $APP_REPO_URL"
echo ""
echo "Next steps:"
echo "1. Create the repository on GitHub: $APP_REPO_URL"
echo "2. Run: cd $APP_DIR && git push app-origin app/$APP_NAME:main"
echo "3. Customize your app-specific configuration"

