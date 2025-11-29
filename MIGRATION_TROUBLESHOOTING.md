# Migration Troubleshooting

## Current Issue

Getting HTTP 400 error when trying to push to the private repository.

## Possible Causes

1. **Repository was initialized with files** - If you created the repo with README, .gitignore, or license, it needs to be empty
2. **Large repository size** - The repository might be too large for a single push
3. **Authentication issue** - GitHub credentials might need refreshing

## Solutions

### Option 1: Verify Repository is Empty

1. Go to: https://github.com/rrader26/activepieces-private
2. Make sure it shows "Get started by creating a new file" (completely empty)
3. If it has files, delete them or recreate the repository

### Option 2: Try SSH Instead of HTTPS

If you have SSH keys set up:

```bash
# Update remote to use SSH
git remote set-url private git@github.com:rrader26/activepieces-private.git

# Try pushing again
git push -u private main
```

### Option 3: Manual Push in Smaller Chunks

```bash
# Push main branch first
git push -u private main

# If that works, push other branches one by one
git push private feature/template-marketplace
git push private feature/custom-analytics
# etc.
```

### Option 4: Clone and Push Fresh

```bash
# Create a fresh clone
cd ..
git clone https://github.com/rrader26/activepieces.git activepieces-temp
cd activepieces-temp

# Add private remote
git remote add private https://github.com/rrader26/activepieces-private.git

# Push
git push -u private main
```

### Option 5: Check GitHub Authentication

```bash
# Test authentication
gh auth status

# Or re-authenticate
gh auth login
```

## Quick Fix Commands

Try these in order:

```bash
# 1. Verify remote URL
git remote get-url private

# 2. Try pushing with verbose output
GIT_TRACE=1 GIT_CURL_VERBOSE=1 git push -u private main

# 3. Check if repository exists and is accessible
curl -I https://github.com/rrader26/activepieces-private

# 4. Try with different authentication
git remote set-url private git@github.com:rrader26/activepieces-private.git
git push -u private main
```

## After Successful Push

Once the push works, update origin to point to private:

```bash
# Backup old origin
git remote add public-fork https://github.com/rrader26/activepieces.git

# Update origin
git remote set-url origin https://github.com/rrader26/activepieces-private.git

# Verify
git remote -v
```

