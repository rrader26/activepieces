# Git Workflow for Custom Activepieces Features

This document outlines how to maintain your custom features while keeping up with Activepieces updates.

## Repository Structure

- **`main`**: Clean Activepieces upstream (tracks `upstream/main`)
- **`custom-features`**: Your branch with all custom implementations
- **`upstream`**: Remote pointing to the official Activepieces repository

## Current Setup

✅ **Completed Setup:**
- Added `upstream` remote pointing to `https://github.com/activepieces/activepieces.git`
- Created `main` branch tracking `upstream/main`
- Created `custom-features` branch with all your custom implementations
- Committed all custom changes to `custom-features` branch

## Your Custom Features

### 1. Custom API Keys System
- **Backend**: `packages/server/api/src/app/custom-features/api-keys/`
- **Frontend**: `packages/react-ui/src/features/custom-api-keys/`
- **Database**: Custom migration `1732000000001-CreateCustomApiKeysTable.ts`
- **Authentication**: Custom `x-api-key` header authentication

### 2. Custom Audit Logs System
- **Backend**: `packages/server/api/src/app/custom-features/audit-logs/`
- **Frontend**: `packages/react-ui/src/app/routes/custom/audit-logs/`
- **Database**: Custom migration `1732000000002-CreateCustomAuditLogsTable.ts`
- **Integration**: Custom eventsHooks service for automatic logging

### 3. Removed Enterprise Features
- Removed Single Sign-On, Signing Keys, and Project Roles from platform menu
- Cleaned up related routes and components

## Workflow for Updates

### 1. Fetch Latest Activepieces Updates
```bash
git fetch upstream
```

### 2. Update Your Main Branch
```bash
git checkout main
git merge upstream/main
```

### 3. Merge Updates into Custom Features
```bash
git checkout custom-features
git merge main
```

### 4. Resolve Any Conflicts
If there are conflicts, resolve them manually:
```bash
# Edit conflicted files
git add .
git commit -m "Resolve merge conflicts with Activepieces updates"
```

### 5. Test Your Custom Features
```bash
npm start
# Test API Keys and Audit Logs functionality
```

## Daily Development Workflow

### Working on Custom Features
```bash
# Always work on the custom-features branch
git checkout custom-features

# Make your changes
# ... edit files ...

# Commit your changes
git add .
git commit -m "Description of your changes"
```

### Updating Activepieces (Weekly/Monthly)
```bash
# 1. Fetch latest changes
git fetch upstream

# 2. Update main branch
git checkout main
git merge upstream/main

# 3. Merge into custom features
git checkout custom-features
git merge main

# 4. Test everything works
npm start
```

## Backup Strategy

### Create Backup Branches
```bash
# Before major updates, create a backup
git checkout custom-features
git checkout -b backup-$(date +%Y%m%d)
git checkout custom-features
```

### Tag Important Versions
```bash
# Tag stable versions
git tag -a v1.0-custom -m "Custom features v1.0"
git push origin v1.0-custom
```

## Troubleshooting

### If Custom Features Break After Update
1. Check if Activepieces changed APIs you're using
2. Look for new TypeScript errors
3. Check if database schema changed
4. Verify authentication/authorization changes

### Rollback Strategy
```bash
# If something breaks, rollback to previous working version
git checkout custom-features
git reset --hard HEAD~1  # Go back one commit
# OR
git checkout backup-20241201  # Go to specific backup
```

## File Organization

### Custom Files (Safe to Modify)
- `packages/server/api/src/app/custom-features/` - All custom backend features
- `packages/react-ui/src/features/custom-*/` - Custom frontend features
- `packages/react-ui/src/app/routes/custom/` - Custom routes
- `packages/server/api/src/app/core/audit/` - Custom audit logging
- `packages/server/api/src/app/database/migration/postgres/173200000000*.ts` - Custom migrations

### Modified Activepieces Files (May Need Updates)
- `packages/server/api/src/app/app.ts` - Added custom modules
- `packages/server/api/src/app/database/database-connection.ts` - Added custom entities
- `packages/server/api/src/app/core/security/security-handler-chain.ts` - Added custom auth handler
- `packages/react-ui/src/app/router/index.tsx` - Added custom routes

## Best Practices

1. **Always test after updates** - Run `npm start` and verify custom features work
2. **Keep custom code separate** - Use `custom-features/` directory structure
3. **Document changes** - Update this file when you add new custom features
4. **Regular backups** - Create backup branches before major updates
5. **Monitor conflicts** - Watch for changes in files you've modified

## Next Steps

1. **Test the current setup** - Verify everything works with `npm start`
2. **Create your first backup** - `git checkout -b backup-$(date +%Y%m%d)`
3. **Plan regular updates** - Set a schedule for updating Activepieces (weekly/monthly)
4. **Monitor Activepieces releases** - Watch their GitHub for new versions

## Emergency Recovery

If you need to start fresh:
```bash
# Clone fresh Activepieces
git clone https://github.com/activepieces/activepieces.git fresh-activepieces
cd fresh-activepieces

# Add your custom features back
# Copy files from your custom-features branch
# Re-implement custom features
```

This workflow ensures you can maintain your custom features while staying up-to-date with Activepieces improvements and security updates.
