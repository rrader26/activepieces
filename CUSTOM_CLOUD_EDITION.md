# Custom Cloud Edition

## Overview

The `CUSTOM_CLOUD` edition is a custom cloud offering that uses your own billing/subscription system while maintaining all the features available in the COMMUNITY edition. This allows you to:

- **Internal Company Use (COMMUNITY)**: All features available without billing restrictions
- **Cloud Offering (CUSTOM_CLOUD)**: Same features but with your custom billing/subscription system

## Architecture

### Edition Types

- **COMMUNITY (`ce`)**: Internal company deployments - all features enabled, no billing
- **CUSTOM_CLOUD (`custom-cloud`)**: Cloud offering with custom billing/subscription system
- **CLOUD (`cloud`)**: ActivePieces' original cloud edition (uses their billing)
- **ENTERPRISE (`ee`)**: Enterprise edition

### How It Works

1. **Module Registration**: `CUSTOM_CLOUD` uses the same modules as `COMMUNITY` edition
2. **Billing System**: Uses your custom subscription plans system (`subscriptionPlanModule`)
3. **Feature Flags**: Features are controlled through subscription plans (pages, collections, etc.)
4. **Platform Service**: `platform.service.ts` routes both `COMMUNITY` and `CUSTOM_CLOUD` to use `platformSubscriptionService`

## Configuration

### Setting the Edition

Set the environment variable:

```bash
AP_EDITION=custom-cloud
```

### Default Behavior

- **COMMUNITY**: Features are enabled by default (internal use)
- **CUSTOM_CLOUD**: Features are controlled by subscription plans (billed customers)

## Key Files Modified

1. **`packages/shared/src/lib/flag/flag.ts`**
   - Added `CUSTOM_CLOUD = 'custom-cloud'` to `ApEdition` enum

2. **`packages/server/api/src/app/platform/platform.service.ts`**
   - `getPlan()`: Routes both `COMMUNITY` and `CUSTOM_CLOUD` to custom subscription system
   - `getUsage()`: Returns `undefined` for both (usage tracking can be added if needed)
   - `update()`: Plan updates handled through subscription plans for both editions

3. **`packages/server/api/src/app/app.ts`**
   - Added `CUSTOM_CLOUD` case that registers same modules as `COMMUNITY`
   - Includes custom billing/subscription module

4. **`packages/server/api/src/app/ee/helper/appearance-helper.ts`**
   - Added `CUSTOM_CLOUD` case for custom branding support

5. **`packages/server/api/src/app/helper/system-validator.ts`**
   - Added `CUSTOM_CLOUD` to execution mode validation (enforces sandboxed execution in production)

## Features

### Available Features (Same as COMMUNITY)

- Page Builder
- Collections (Data Models)
- Custom Branding
- Custom API Keys
- Audit Logs
- Flow Templates
- Global Connections
- Analytics
- Git Repository Sync
- Project Roles
- Custom Subscription Plans
- Custom Billing System

### Feature Flag Control

Features can be enabled/disabled per subscription plan:
- `pagesEnabled`: Enable/disable page builder
- `collectionsEnabled`: Enable/disable collections
- `customAppearanceEnabled`: Enable/disable custom branding
- And all other feature flags...

## Usage

### For Internal Company Use

```bash
AP_EDITION=ce
```

All features available, no billing restrictions.

### For Cloud Offering

```bash
AP_EDITION=custom-cloud
```

Features controlled by subscription plans. Customers subscribe to plans that enable specific features.

## Subscription Plans

Subscription plans are managed through:
- `packages/server/api/src/app/custom-features/subscription-plans/`

Each plan defines:
- Feature flags (pages, collections, etc.)
- Limits (user seats, flows, tables, etc.)
- Stripe integration (optional)

## Differences from ActivePieces Cloud

- Uses your own billing/subscription system
- No dependency on ActivePieces' EE billing code
- Full control over feature flags and limits
- Can customize pricing and plans as needed

## Migration from COMMUNITY to CUSTOM_CLOUD

If you want to convert an internal deployment to a cloud offering:

1. Set `AP_EDITION=custom-cloud`
2. Create subscription plans with desired features
3. Assign platforms to subscription plans
4. Features will be controlled by the assigned plan

## Notes

- The `CUSTOM_CLOUD` edition enforces sandboxed execution in production (same as `CLOUD`/`ENTERPRISE`)
- Custom branding is supported when `customAppearanceEnabled` is true in the subscription plan
- All features from COMMUNITY edition are available, just controlled by subscription plans


