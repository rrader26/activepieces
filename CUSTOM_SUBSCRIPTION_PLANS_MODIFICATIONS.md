# Custom Subscription Plans with Stripe Integration

This document tracks all custom modifications made to implement a custom subscription plan management system with Stripe integration.

## Branch: `feature/custom-stripe-subscriptions`

**Base Branch:** `custom-features`

## Overview

This feature adds a complete subscription plan management system that allows admins to:
- Define custom subscription plans with features and pricing
- Automatically create Stripe products and prices
- Manage plans through an admin UI
- Configure features, limits, and pricing (monthly/annual)

## Files Created/Modified

### Backend (Server API)

#### 1. Subscription Plan Entity
**File:** `packages/server/api/src/app/custom-features/subscription-plans/subscription-plan-entity.ts`

**New File** - Database entity for subscription plans.

**Schema:**
- `name`: Plan name (e.g., "Professional", "Enterprise")
- `description`: Optional plan description
- `isActive`: Whether plan is active
- `isDefault`: Whether this is the default plan
- `monthlyPrice`: Monthly price in cents
- `annualPrice`: Annual price in cents
- `stripeMonthlyPriceId`: Stripe price ID for monthly billing
- `stripeAnnualPriceId`: Stripe price ID for annual billing
- `stripeProductId`: Stripe product ID
- `features`: JSON object containing all feature flags and limits
- `displayOrder`: Order for displaying plans
- `trialDays`: Number of trial days

**Features Object:**
- Limits: `tasksLimit`, `activeFlowsLimit`, `userSeatsLimit`, `projectsLimit`, `agentsLimit`, `mcpLimit`, `tablesLimit`, `includedAiCredits`, `aiCreditsOverageLimit`
- Feature Flags: `environmentsEnabled`, `analyticsEnabled`, `showPoweredBy`, `auditLogEnabled`, `embeddingEnabled`, `managePiecesEnabled`, `manageTemplatesEnabled`, `customAppearanceEnabled`, `manageProjectsEnabled`, `projectRolesEnabled`, `customDomainsEnabled`, `globalConnectionsEnabled`, `customRolesEnabled`, `apiKeysEnabled`, `ssoEnabled`, `tablesEnabled`, `todosEnabled`, `agentsEnabled`, `mcpsEnabled`

#### 2. Subscription Plan Service
**File:** `packages/server/api/src/app/custom-features/subscription-plans/subscription-plan-service.ts`

**New File** - Service layer with Stripe integration.

**Key Features:**
- `create()`: Creates plan and Stripe product/prices
- `update()`: Updates plan and syncs with Stripe
- `delete()`: Soft deletes plan and archives Stripe product
- `getAll()`: Gets all plans
- `getActive()`: Gets active plans only
- `getDefault()`: Gets default plan
- `getById()`: Gets plan by ID

**Stripe Integration:**
- Automatically creates Stripe product when plan is created
- Creates monthly and annual prices in Stripe
- Updates Stripe product when plan is updated
- Archives Stripe product/prices when plan is deleted

#### 3. Subscription Plan Controller
**File:** `packages/server/api/src/app/custom-features/subscription-plans/subscription-plan-controller.ts`

**New File** - Admin API endpoints.

**Endpoints:**
- `GET /v1/admin/subscription-plans` - Get all plans (admin only)
- `GET /v1/admin/subscription-plans/active` - Get active plans (public)
- `GET /v1/admin/subscription-plans/:id` - Get plan by ID (admin only)
- `POST /v1/admin/subscription-plans` - Create plan (admin only)
- `PUT /v1/admin/subscription-plans` - Update plan (admin only)
- `DELETE /v1/admin/subscription-plans/:id` - Delete plan (admin only)

**Authorization:**
- Admin endpoints require `PlatformRole.ADMIN`
- Active plans endpoint is public (for user signup)

#### 4. Subscription Plan Module
**File:** `packages/server/api/src/app/custom-features/subscription-plans/subscription-plan-module.ts`

**New File** - Module registration.

#### 5. Database Migration
**File:** `packages/server/api/src/app/database/migration/postgres/1761919230-AddSubscriptionPlans.ts`

**New File** - Creates `subscription_plan` table.

#### 6. Database Connection
**File:** `packages/server/api/src/app/database/database-connection.ts`

**Changes:**
- Added `SubscriptionPlanEntity` import
- Added entity to `getEntities()` array

#### 7. App Registration
**File:** `packages/server/api/src/app/app.ts`

**Changes:**
- Added `subscriptionPlanModule` import
- Registered module in `ApEdition.COMMUNITY` case

### Frontend (React UI)

#### 8. Subscription Plan API
**File:** `packages/react-ui/src/features/subscription-plans/lib/subscription-plan-api.ts`

**New File** - API client for subscription plans.

#### 9. Subscription Plan Hooks
**File:** `packages/react-ui/src/features/subscription-plans/lib/subscription-plan-hooks.ts`

**New File** - React Query hooks.

**Hooks:**
- `useGetAll()`: Get all plans
- `useGetActive()`: Get active plans
- `useGetById()`: Get plan by ID
- `useCreate()`: Create plan mutation
- `useUpdate()`: Update plan mutation
- `useDelete()`: Delete plan mutation

#### 10. Subscription Plans Table
**File:** `packages/react-ui/src/features/subscription-plans/components/subscription-plans-table.tsx`

**New File** - Table component to display plans.

**Features:**
- Displays plan name, description, pricing
- Shows active/inactive status
- Shows default plan badge
- Edit and delete actions

#### 11. Upsert Subscription Plan Dialog
**File:** `packages/react-ui/src/features/subscription-plans/components/upsert-subscription-plan-dialog.tsx`

**New File** - Form dialog for creating/editing plans.

**Form Fields:**
- Basic: Name, Description, Display Order
- Pricing: Monthly Price, Annual Price, Trial Days
- Features & Limits: All limit fields
- Feature Flags: All boolean feature toggles
- Settings: Active, Default Plan

#### 12. Subscriptions Page
**File:** `packages/react-ui/src/app/routes/platform/setup/subscriptions/index.tsx`

**New File** - Main admin page for subscription management.

#### 13. Router
**File:** `packages/react-ui/src/app/router/index.tsx`

**Changes:**
- Added route `/platform/setup/subscriptions`
- Added `SubscriptionsPage` import

#### 14. Sidebar Navigation
**File:** `packages/react-ui/src/app/components/sidebar/platform/index.tsx`

**Changes:**
- Added "Subscriptions" link to Setup menu

## Environment Variables Required

```
STRIPE_SECRET_KEY=sk_test_... or sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_... (for future webhook handling)
```

## Stripe Setup

When a subscription plan is created:
1. Stripe product is created with plan name/description
2. Monthly price is created if `monthlyPrice > 0`
3. Annual price is created if `annualPrice > 0`
4. Product and price IDs are stored in the database

When a plan is updated:
- Stripe product is updated
- Old prices are archived
- New prices are created if prices changed

When a plan is deleted:
- Plan is soft-deleted (isActive = false)
- Stripe product is archived
- Stripe prices are archived

## Database Schema

```sql
CREATE TABLE "subscription_plan" (
    "id" character varying(21) NOT NULL,
    "created" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    "updated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    "name" character varying NOT NULL,
    "description" character varying,
    "isActive" boolean NOT NULL DEFAULT true,
    "isDefault" boolean NOT NULL DEFAULT false,
    "monthlyPrice" integer NOT NULL DEFAULT 0,
    "annualPrice" integer NOT NULL DEFAULT 0,
    "stripeMonthlyPriceId" character varying,
    "stripeAnnualPriceId" character varying,
    "stripeProductId" character varying,
    "features" jsonb NOT NULL,
    "displayOrder" integer,
    "trialDays" integer,
    CONSTRAINT "PK_subscription_plan_id" PRIMARY KEY ("id")
);

CREATE INDEX "idx_subscription_plan_active" ON "subscription_plan" ("isActive");
CREATE INDEX "idx_subscription_plan_default" ON "subscription_plan" ("isDefault");
```

## Upgrade Strategy

When upgrading Activepieces:

1. **Check for conflicts** in:
   - `database-connection.ts` (entity registration)
   - `app.ts` (module registration)
   - Migration files (ensure migration runs)

2. **Preserve custom files:**
   - All files in `custom-features/subscription-plans/` are new
   - Migration file should be preserved

3. **Environment variables:**
   - Ensure `STRIPE_SECRET_KEY` is set
   - Optional: `STRIPE_WEBHOOK_SECRET` for webhook handling

4. **Stripe integration:**
   - Plans will automatically sync with Stripe
   - If Stripe key is not set, plans can still be created (without Stripe sync)

## Testing Checklist

- [ ] Create subscription plan via admin UI
- [ ] Verify Stripe product is created
- [ ] Verify Stripe prices are created (monthly/annual)
- [ ] Edit subscription plan
- [ ] Verify Stripe product is updated
- [ ] Delete subscription plan
- [ ] Verify plan is soft-deleted (isActive = false)
- [ ] Verify Stripe product is archived
- [ ] View active plans (public endpoint)
- [ ] Test all feature flags and limits

## Next Steps (Future Implementation)

1. **User-facing subscription signup:**
   - Create checkout session creation endpoint
   - Build subscription signup UI
   - Handle Stripe webhooks for subscription events

2. **Platform plan assignment:**
   - Assign subscription plan to platform when user subscribes
   - Apply features and limits from subscription plan
   - Handle subscription changes/upgrades

3. **Webhook handling:**
   - Handle `customer.subscription.created`
   - Handle `customer.subscription.updated`
   - Handle `customer.subscription.deleted`
   - Update platform plan based on subscription status

## Notes

- Prices are stored in cents (integer) in database, but displayed as dollars in UI
- Stripe integration is optional - plans can work without Stripe if key is not set
- Plans are soft-deleted (isActive = false) instead of hard-deleted
- Only one plan can be set as default at a time
- All admin endpoints require PlatformRole.ADMIN
- Active plans endpoint is public for user signup flow

