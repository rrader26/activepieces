# Git Workflow for Activepieces Custom Features

This document outlines the Git workflow for maintaining custom features alongside Activepieces updates.

## Quick Start

### 1. Setup (One-time)
```bash
# Add upstream remote
git remote add upstream https://github.com/activepieces/activepieces.git

# Setup workflow
./scripts/git-workflow.sh setup
```

### 2. Daily Workflow
```bash
# Save checkpoint every 15-30 minutes
./scripts/git-workflow.sh checkpoint "working on API"

# Or with push
./scripts/git-workflow.sh checkpoint-push "API complete"

# Create new feature
./scripts/git-workflow.sh new-feature branding-fixes

# Check status
./scripts/git-workflow.sh status
```

### 3. Upgrading Activepieces
```bash
# Check upgrade status
./scripts/upgrade-activepieces.sh status

# Upgrade to latest
./scripts/upgrade-activepieces.sh upgrade

# Upgrade to specific version
./scripts/upgrade-activepieces.sh upgrade 0.70.8
```

## Branch Strategy

- **`main`**: Always tracks upstream Activepieces
- **`custom-features`**: Contains all our custom features
- **`feat/*`**: Feature branches for specific work

## Workflow Commands

### Git Workflow Script (`./scripts/git-workflow.sh`)

| Command | Description | Example |
|---------|-------------|---------|
| `new-feature <name>` | Create new feature branch | `./scripts/git-workflow.sh new-feature branding-fixes` |
| `checkpoint [msg]` | Save checkpoint | `./scripts/git-workflow.sh checkpoint "working on API"` |
| `checkpoint-push [msg]` | Save checkpoint and push | `./scripts/git-workflow.sh checkpoint-push "API complete"` |
| `update-upstream` | Update from Activepieces | `./scripts/git-workflow.sh update-upstream` |
| `merge-custom` | Merge custom features to main | `./scripts/git-workflow.sh merge-custom` |
| `status` | Show status | `./scripts/git-workflow.sh status` |

### Upgrade Script (`./scripts/upgrade-activepieces.sh`)

| Command | Description | Example |
|---------|-------------|---------|
| `upgrade [version]` | Upgrade Activepieces | `./scripts/upgrade-activepieces.sh upgrade 0.70.8` |
| `status` | Show upgrade status | `./scripts/upgrade-activepieces.sh status` |
| `backup` | Create backup branch | `./scripts/upgrade-activepieces.sh backup` |

## Git Aliases (Optional)

Add to your `~/.gitconfig`:

```ini
[alias]
    ckpt = "!f() { git add -A && git commit -m \"chore(wip): checkpoint $(date +%H:%M)\" && echo \"Checkpoint saved at $(date)\"; }; f"
    ckpt-push = "!f() { git add -A && git commit -m \"chore(wip): checkpoint $(date +%H:%M)\" && git push && echo \"Checkpoint saved and pushed at $(date)\"; }; f"
    new-feat = "!f() { git checkout main && git pull --rebase && git checkout -b \"feat/$1\" && echo \"Created feature branch: feat/$1\"; }; f"
    custom-status = "!f() { echo \"=== Custom Features Status ===\"; git log --oneline --grep=\"custom\\|feat\\|fix\" -10; echo \"\n=== Uncommitted Changes ===\"; git status --short; }; f"
```

## Best Practices

### 1. Frequent Commits
- Commit every 15-30 minutes
- Use descriptive commit messages
- Use conventional commits: `feat:`, `fix:`, `chore:`

### 2. Before Starting Work
```bash
# Always start from updated main
git checkout main
git pull --rebase

# Create feature branch
./scripts/git-workflow.sh new-feature my-feature
```

### 3. During Development
```bash
# Save checkpoints frequently
./scripts/git-workflow.sh checkpoint "working on component"

# Push regularly
./scripts/git-workflow.sh checkpoint-push "component complete"
```

### 4. Before Upgrading
```bash
# Always backup first
./scripts/upgrade-activepieces.sh backup

# Check status
./scripts/upgrade-activepieces.sh status

# Commit all work
./scripts/git-workflow.sh checkpoint-push "before upgrade"
```

### 5. After Upgrading
```bash
# Test thoroughly
npm run dev
npm test

# Fix any issues
./scripts/git-workflow.sh checkpoint "fixes after upgrade"

# Push changes
git push
```

## Troubleshooting

### Merge Conflicts During Upgrade
```bash
# Resolve conflicts manually
git status
# Edit conflicted files
git add <resolved-files>
git rebase --continue
```

### Lost Work
```bash
# Check reflog for lost commits
git reflog

# Recover specific commit
git checkout <commit-hash>
git checkout -b recovered-work
```

### Upstream Issues
```bash
# Reset to last known good state
git checkout custom-features
git reset --hard <last-good-commit>

# Or restore from backup
git checkout backup-YYYYMMDD-HHMMSS
```

## File Structure

```
activepieces-main/
├── scripts/
│   ├── git-workflow.sh          # Daily workflow commands
│   └── upgrade-activepieces.sh  # Upgrade commands
├── .gitconfig-workflow          # Git aliases and config
├── .gitignore-custom           # Additional ignore patterns
└── README-GIT-WORKFLOW.md      # This file
```

## Safety Features

1. **Automatic Backups**: Every upgrade creates a backup branch
2. **Stash Safety**: Uncommitted changes are stashed before operations
3. **Conflict Detection**: Scripts detect and report merge conflicts
4. **Status Checking**: Always check status before major operations

## Integration with IDE

### VS Code
Add to `.vscode/settings.json`:
```json
{
    "git.enableSmartCommit": true,
    "git.confirmSync": false,
    "git.autofetch": true
}
```

### Terminal Aliases
Add to your shell profile (`~/.zshrc` or `~/.bashrc`):
```bash
alias gckpt='./scripts/git-workflow.sh checkpoint'
alias gckpt-push='./scripts/git-workflow.sh checkpoint-push'
alias gstatus='./scripts/git-workflow.sh status'
alias gupgrade='./scripts/upgrade-activepieces.sh upgrade'
```

This workflow ensures you can safely upgrade Activepieces while preserving all your custom work!
