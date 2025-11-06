# Migration Plan: Upgrading to v0.71.1 and Re-implementing Custom Features

## Strategy
1. Start from clean v0.71.1 base
2. Systematically add back custom features
3. Replace EE dependencies incrementally with local implementations
4. Document each step for future upgrades

## Current Custom Features to Re-implement

### 1. Subscription Plans & Billing
- **Backend**: `packages/server/api/src/app/custom-features/subscription-plans/`
- **Frontend**: `packages/react-ui/src/features/subscription-plans/`
- **Database**: `platform_plan` table, `subscription_plan` table
- **Dependencies**: Stripe API integration
- **EE Replacements**: `@activepieces/ee-shared` types → local types

### 2. Analytics Dashboard
- **Backend**: `packages/server/api/src/app/custom-features/analytics/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/analytics/`
- **Database**: Uses existing `flow`, `flow_run`, `project` tables
- **EE Replacements**: None needed (standalone)

### 3. Projects Management
- **Backend**: `packages/server/api/src/app/custom-features/projects/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/projects/`
- **Database**: Uses existing `project` table
- **EE Replacements**: `PlatformPlanHelper` → `SubscriptionLimitsHelper`

### 4. Global Connections
- **Backend**: `packages/server/api/src/app/custom-features/global-connections/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/setup/connections/`
- **Database**: Uses existing `app_connection` table
- **EE Replacements**: None needed (standalone)

### 5. Flow Templates
- **Backend**: `packages/server/api/src/app/custom-features/flow-templates/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/setup/custom-templates/`
- **Database**: `custom_flow_template` table
- **EE Replacements**: `@activepieces/ee-shared` types → local types

### 6. Environments (Git Sync)
- **Backend**: `packages/server/api/src/app/custom-features/git-sync/`
- **Frontend**: `packages/react-ui/src/app/routes/projects/:projectId/settings/environments/`
- **Database**: `custom_git_repo` table
- **EE Replacements**: `@activepieces/ee-shared` Git types → local types

### 7. Audit Logs
- **Backend**: `packages/server/api/src/app/custom-features/audit-logs/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/security/audit-logs/`
- **Database**: `custom_audit_log` table
- **EE Replacements**: `@activepieces/ee-shared` event types → local types

### 8. API Keys
- **Backend**: `packages/server/api/src/app/custom-features/api-keys/`
- **Frontend**: Uses existing API key UI
- **Database**: `custom_api_key` table
- **EE Replacements**: None needed (standalone)

### 9. Branding
- **Backend**: `packages/server/api/src/app/custom-features/branding/`
- **Frontend**: `packages/react-ui/src/app/routes/platform/setup/branding/`
- **Database**: `custom_branding` table
- **EE Replacements**: None needed (standalone)

## Migration Steps

### Phase 1: Setup Clean Base
1. Create backup branch of current work
2. Checkout clean v0.71.1
3. Verify it compiles and runs

### Phase 2: Create Local Type Definitions
1. Create `packages/react-ui/src/lib/local-types.ts` with:
   - `PlanName`, `StripePlanName`, `StartTrialParams`
   - `ApplicationEvent`, `ApplicationEventName`
   - `CreateFlowTemplateRequest`
   - `CustomDomain`, `SigningKey`, `ProjectMemberWithUser`
2. Create `packages/server/api/src/app/helper/local-types.ts` for backend types

### Phase 3: Re-implement Features Systematically
For each feature (in dependency order):
1. Copy feature code
2. Replace EE imports with local types
3. Add database migrations
4. Test feature
5. Document any EE replacements made

### Phase 4: Replace EE Dependencies Incrementally
1. Identify all `@activepieces/ee-shared` imports
2. For each import:
   - Determine if needed
   - Create local replacement
   - Update all usages
   - Test
   - Document

### Phase 5: Final Cleanup
1. Verify no EE imports in custom code
2. Run full test suite
3. Document upgrade process for future

## Database Migrations Needed
- `subscription_plan` table
- `platform_plan` table (if not exists)
- `custom_flow_template` table
- `custom_git_repo` table
- `custom_audit_log` table
- `custom_api_key` table
- `custom_branding` table

## Notes
- Keep EE code available as reference
- Test each feature after implementation
- Document breaking changes
- Create feature flags if needed for gradual rollout

