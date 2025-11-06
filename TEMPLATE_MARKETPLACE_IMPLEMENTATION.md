# Template Marketplace Implementation Summary

## Overview
Implemented a complete template marketplace system that allows users to:
- Browse public templates from all platforms
- Purchase/rent templates (FREE, SELL one-time, RENT per-execution)
- Load templates into their projects as flows
- Track executions for rental billing

## Completed Components

### 1. Database Tables
- **`template_purchase`**: Tracks template purchases/rentals
  - Fields: templateId, buyerUserId, buyerPlatformId, buyerProjectId, monetizationType, purchasePrice, stripePaymentIntentId, status, expiresAt
  - Statuses: PENDING, COMPLETED, FAILED, CANCELLED
  
- **`template_execution`**: Tracks executions for rental billing
  - Fields: templateId, purchaseId, flowId, flowRunId, buyerUserId, buyerPlatformId, buyerProjectId, runStatus, costPerExecution, charged, stripeChargeId, chargedAt
  - Only successful runs are charged for rental templates

### 2. Backend Services

#### `template-purchase-service.ts`
- `purchaseTemplate()`: Handles FREE, SELL, and RENT templates
  - FREE: Instant access, creates flow immediately
  - SELL: Creates Stripe checkout session, flow created after payment
  - RENT: Instant access, billing tracked per execution
- `loadTemplateIntoProject()`: Creates flow from template using `flowService` and `flowVersionService.applyOperation()`
- `trackExecution()`: Records template executions for rental billing

#### `custom-flow-template-service.ts`
- `listPublic()`: Queries all public templates from ALL platforms (no platformId filter)
  - Fixed JOIN to use `user_identity` table for author email/name
  - Query: `WHERE isPublic = true AND type = 'PLATFORM'`

#### `custom-flow-template-controller.ts`
- `GET /v1/custom-flow-templates?publicOnly=true`: Lists public templates from all platforms
  - Fixed query parameter parsing (handles string/boolean conversion)
  - Added comprehensive logging
- `POST /v1/custom-flow-templates/:id/purchase`: Purchase/rent a template
  - Returns: `{ purchaseId, flowId, checkoutUrl, status }`

### 3. Database Migrations
- `1762500000000-CreateTemplatePurchaseAndExecutionTables.ts`: Creates both tables with proper indexes and foreign keys
- Registered in `postgres-connection.ts` for COMMUNITY edition

### 4. Frontend (Marketplace Page)
- Location: `packages/react-ui/src/app/routes/marketplace/index.tsx`
- API: `customFlowTemplateApi.listPublic()` calls `/v1/custom-flow-templates?publicOnly=true`
- Displays: Template name, description, price/rent info, author, pieces used
- **Template Preview**: Clicking a template navigates to `/marketplace/:templateId` for full canvas preview

### 5. Template Preview Page (NEW)
- Location: `packages/react-ui/src/app/routes/marketplace/template-id/index.tsx`
- **Interactive Canvas**: Uses ActivePieces' existing FlowCanvas component in readonly mode
- **Features**:
  - Left sidebar: Template info, author, pricing, pieces, tags, "Add to Cart" button
  - Right canvas: Full interactive flow visualization with zoom/pan controls
  - Canvas controls: Zoom in/out, fit to view, pan mode
  - Read-only view: Users can explore flow structure but cannot edit
- **Canvas Component**: `TemplateCanvasPreview` wraps FlowCanvas with canvas controls

## Key Implementation Details

### Template Query (Marketplace)
- **No platformId filter** - queries across all platforms
- Uses `LEFT JOIN user_identity` for author information
- Filters: `isPublic = true AND type = 'PLATFORM'`

### Template Purchase Flow
1. **FREE Templates**: 
   - Create purchase record with status COMPLETED
   - Load template into project immediately
   - Return flowId

2. **SELL Templates**:
   - Create purchase record with status PENDING
   - Create Stripe checkout session
   - Return checkoutUrl (flowId is null until payment)
   - **TODO**: Handle Stripe webhook to complete purchase after payment

3. **RENT Templates**:
   - Create purchase record with status COMPLETED
   - Load template into project immediately
   - Track executions via `trackExecution()` method
   - **TODO**: Background job to charge for successful executions

### Execution Tracking
- Only tracks executions for RENT templates
- Records created when flow runs complete
- Only successful runs (`runStatus = 'SUCCESS'`) are charged
- Tracks: flowRunId, costPerExecution, charged status

## Shopping Cart Implementation (NEW)

### Frontend Cart System
- **Cart Store** (`template-cart-store.ts`): Zustand store with persistence
  - Manages cart items with template and project info
  - Groups items by type (FREE, RENT, SELL)
  - Calculates total price for SELL items
  
- **Cart Components**:
  - `CartIcon`: Shows cart icon with item count badge
  - `CartDrawer`: Slide-out drawer with cart items, summary, and checkout button
  
- **Marketplace Integration**:
  - "Add to Cart" button on each template card
  - Cart icon in marketplace header
  - Shows "In Cart" state for already-added templates

### Backend Cart Checkout
- **Endpoint**: `POST /v1/custom-flow-templates/cart/checkout`
  - Accepts array of `{ templateId, projectId }` items
  - Processes items by monetization type:
    - **FREE**: Instant access, creates flows immediately
    - **RENT**: Instant access, creates flows immediately, tracks executions
    - **SELL**: Creates single Stripe checkout session for all paid items
  - Returns: `purchaseIds`, `flowIds`, `checkoutUrl`, `status`, counts

### Checkout Flow
1. User adds multiple templates to cart
2. Clicks checkout button
3. Backend processes:
   - FREE/RENT items: Created immediately, flows loaded
   - SELL items: Single Stripe checkout session created
4. If Stripe checkout needed: User redirected to Stripe
5. After payment: Stripe webhook completes purchases and loads flows

## Remaining TODOs

1. **Stripe Webhook Handler for Cart Checkout**
   - Handle `checkout.session.completed` event for cart checkout
   - Identify cart checkout via metadata `type: 'template_cart_checkout'`
   - Update all purchase records to COMPLETED
   - Load all templates into projects as flows

2. **Display Purchased Templates**
   - Query purchased templates in `list()` method
   - Join with `template_purchase` table
   - Mark templates with `isPurchased: true` flag
   - Show purchased templates in templates page
   - Prevent editing marketplace fields for purchased templates

3. **Execution Tracking Integration**
   - Hook into flow run completion
   - Call `trackExecution()` when flows created from templates run
   - Track in `flow-run-service.ts` or `flow-run-side-effects.ts`

4. **Billing Job for Rentals**
   - Background job to process uncharged rental executions
   - Create Stripe charges for successful runs
   - Update execution records with stripeChargeId

5. **Author Payment Tracking**
   - Track author information in purchase records
   - Calculate payments due to authors
   - Create payment distribution system

## Files Modified/Created

### Created
- `packages/server/api/src/app/custom-features/flow-templates/template-purchase-entity.ts`
- `packages/server/api/src/app/custom-features/flow-templates/template-execution-entity.ts`
- `packages/server/api/src/app/custom-features/flow-templates/template-purchase-service.ts`
- `packages/server/api/src/app/database/migration/postgres/1762500000000-CreateTemplatePurchaseAndExecutionTables.ts`
- `packages/react-ui/src/features/template-cart/lib/template-cart-store.ts`
- `packages/react-ui/src/features/template-cart/lib/template-cart-api.ts`
- `packages/react-ui/src/features/template-cart/components/cart-icon.tsx`
- `packages/react-ui/src/features/template-cart/components/cart-drawer.tsx`

### Modified
- `packages/server/api/src/app/custom-features/flow-templates/custom-flow-template-service.ts`
  - Fixed `listPublic()` to query all platforms
  - Fixed JOIN to use `user_identity` table
  
- `packages/server/api/src/app/custom-features/flow-templates/custom-flow-template-controller.ts`
  - Added `publicOnly` query parameter handling
  - Added `POST /:id/purchase` endpoint
  - Added `POST /cart/checkout` endpoint for cart checkout
  - Fixed nullable types in response schema

- `packages/server/api/src/app/custom-features/flow-templates/template-purchase-service.ts`
  - Added `checkoutCart()` method to process multiple templates
  - Handles mixed cart (FREE, RENT, SELL items)
  - Creates single Stripe checkout session for all SELL items

- `packages/react-ui/src/app/routes/marketplace/index.tsx`
  - Added cart integration
  - "Add to Cart" button on template cards
  - Cart icon in header

- `packages/server/api/src/app/database/postgres-connection.ts`
  - Registered new migration for COMMUNITY edition

## Testing Notes

- Marketplace should show templates from all platforms when `publicOnly=true`
- FREE templates should load immediately
- SELL templates should redirect to Stripe checkout
- RENT templates should load immediately but track executions

## Stripe Configuration

**See [TEMPLATE_MARKETPLACE_STRIPE_SETUP.md](./TEMPLATE_MARKETPLACE_STRIPE_SETUP.md) for complete setup instructions.**

### Quick Reference

- **Environment Variables Required**:
  - `STRIPE_SECRET_KEY`: Stripe API secret key (from Dashboard)
  - `STRIPE_WEBHOOK_SECRET`: Webhook signing secret (from Dashboard)
  
- **Webhook Endpoint**: `/v1/custom-flow-templates/webhook/stripe`
- **Stripe API Version**: `2025-05-28.basil`
- **Supported Event**: `checkout.session.completed`

- **Checkout Session Metadata**:
  - Single Purchase: `type: 'template_purchase'`, `purchaseId`, `templateId`, `userId`, `platformId`, `projectId`
  - Cart Checkout: `type: 'template_cart_checkout'`, `purchaseIds` (comma-separated), `userId`, `platformId`

