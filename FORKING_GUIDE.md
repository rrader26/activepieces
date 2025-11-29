# Forking Guide for Multiple Apps

This guide explains how to use this ActivePieces codebase as a base for multiple applications.

## Option 1: Create Separate GitHub Repositories (Recommended)

For each new app, create a new repository based on this fork:

### Steps:

1. **Create a new repository on GitHub** (e.g., `my-app-1`, `my-app-2`)

2. **Clone the fork and create a new branch for your app:**
   ```bash
   # Clone your fork
   git clone https://github.com/rrader26/activepieces.git my-app-1
   cd my-app-1
   
   # Add the new app's remote
   git remote add app-origin https://github.com/rrader26/my-app-1.git
   
   # Create a new branch for this app
   git checkout -b app/my-app-1
   
   # Push to the new repository
   git push app-origin app/my-app-1:main
   ```

3. **Update package.json** for each app:
   ```json
   {
     "name": "my-app-1",
     "version": "1.0.0",
     ...
   }
   ```

## Option 2: Use Git Subtree or Separate Branches

Keep everything in one repository but use branches:

```bash
# Create a new branch for app 2
git checkout -b app/my-app-2

# Make app-specific changes
# ... modify files ...

# Push to separate remote
git remote add app2 https://github.com/rrader26/my-app-2.git
git push app2 app/my-app-2:main
```

## Option 3: Template Repository

Make this repository a template on GitHub:

1. Go to repository settings on GitHub
2. Check "Template repository"
3. Others can use "Use this template" to create new repos

## Recommended Structure for Multiple Apps

For each app, you'll want to:

1. **Update branding** (in `packages/react-ui/src/app/routes/platform/setup/branding/`)
2. **Update environment variables** (in `packages/server/api/.env`)
3. **Customize pieces** (in `packages/pieces/`)
4. **Update metadata** (package.json, README.md, etc.)

## Script to Create New App Fork

Save this as `scripts/create-app-fork.sh`:

```bash
#!/bin/bash

APP_NAME=$1
APP_REPO_URL=$2

if [ -z "$APP_NAME" ] || [ -z "$APP_REPO_URL" ]; then
  echo "Usage: ./create-app-fork.sh <app-name> <repo-url>"
  echo "Example: ./create-app-fork.sh my-app-1 https://github.com/rrader26/my-app-1.git"
  exit 1
fi

# Create app directory
mkdir -p ../$APP_NAME
cd ../$APP_NAME

# Clone the base fork
git clone https://github.com/rrader26/activepieces.git .
git checkout -b app/$APP_NAME

# Add app-specific remote
git remote add app-origin $APP_REPO_URL

# Update package.json
sed -i '' "s/\"name\": \"activepieces\"/\"name\": \"$APP_NAME\"/" package.json

# Initial commit
git add .
git commit -m "feat: initialize $APP_NAME app"

# Push to app repository
git push app-origin app/$APP_NAME:main

echo "Created app fork: $APP_NAME"
echo "Repository: $APP_REPO_URL"
```

## Keeping Apps in Sync

To sync updates from the base fork to your apps:

```bash
# In your app repository
git remote add upstream-base https://github.com/rrader26/activepieces.git
git fetch upstream-base
git merge upstream-base/main
```

## Best Practices

1. **Keep base fork updated** - Regularly pull from `upstream` (original ActivePieces)
2. **App-specific branches** - Use feature branches for app-specific changes
3. **Environment separation** - Use different `.env` files for each app
4. **Database separation** - Use different databases for each app instance
5. **Documentation** - Keep app-specific README files

## Current Setup

Your current git remotes:
- `origin`: https://github.com/rrader26/activepieces.git (your fork)
- `upstream`: https://github.com/activepieces/activepieces.git (original)
- `skuflow`: https://github.com/rrader26/SKUFlowAI_Pieces.git (another fork)

