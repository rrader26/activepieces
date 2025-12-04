# Nx Daemon Performance Fix

## Issue
The Nx Daemon is taking too long to calculate the project graph, causing startup delays.

## Solutions

### Option 1: Disable Daemon (Quick Fix)
Add to your `.env.local` or set as environment variable:
```bash
NX_DAEMON=false
```

Then start the dev server:
```bash
npm run dev
```

### Option 2: Restart Daemon (Recommended)
```bash
# Reset Nx cache and restart daemon
npx nx reset

# Kill any stuck daemon processes
pkill -f "nx daemon"

# Start dev server (daemon will restart automatically)
npm run dev
```

### Option 3: Increase Daemon Timeout
If you want to keep the daemon but give it more time, you can set:
```bash
NX_DAEMON_TIMEOUT=60000  # 60 seconds
```

## Why This Happens
- Large monorepo with many projects (200+ pieces)
- Complex dependency graph
- First-time graph calculation after cache reset
- Daemon process may be stuck or slow

## Long-term Solutions
1. **Optimize .nxignore**: Ensure all large external directories are ignored
2. **Split monorepo**: Consider splitting into smaller workspaces if it grows further
3. **Upgrade Nx**: Newer versions have better performance
4. **Use Nx Cloud**: Can help with caching and performance

## Current .nxignore
The following directories are already ignored:
- Flowise-main/
- n8n-master/
- baserow/
- cal.com-main/
- documenso-main/
- And others...

## Quick Start Command
```bash
NX_DAEMON=false npm run dev
```

