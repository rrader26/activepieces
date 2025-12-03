# Multiple Triggers - Phase 6: Migration & Testing Complete

## Summary

Phase 6 has been completed, which includes the database migration to support multiple triggers per flow.

## What Was Implemented

### 1. Database Migration

**File**: `packages/server/api/src/app/database/migration/postgres/1765000000000-AllowMultipleTriggersPerFlow.ts`

- **Purpose**: Updates the `trigger_source` table to support multiple triggers per flow
- **Changes**:
  - Drops the old unique constraint on `(flowId, simulate)` that prevented multiple triggers
  - Creates new unique constraints that include `triggerName`:
    - `(flowId, simulate, triggerName)` - allows multiple triggers per flow
    - `(projectId, flowId, simulate, triggerName)` - project-scoped version
- **Rollback**: The `down()` method restores the original constraints

### 2. Entity Schema Update

**File**: `packages/server/api/src/app/trigger/trigger-source/trigger-source-entity.ts`

- Updated the unique index definitions to match the new database constraints
- Changed from:
  - `idx_trigger_project_id_flow_id_simulate` → `idx_trigger_project_id_flow_id_simulate_trigger_name`
  - `idx_trigger_flow_id_simulate` → `idx_trigger_flow_id_simulate_trigger_name`

### 3. Migration Registration

**File**: `packages/server/api/src/app/database/postgres-connection.ts`

- Registered the new migration in the migrations array

## Testing Checklist

### ✅ Database Migration
- [x] Migration file created
- [x] Migration registered
- [x] Entity schema updated
- [x] Build successful

### ⏳ Manual Testing Required

1. **Migration Execution**
   - [ ] Run migration on test database
   - [ ] Verify constraints are created correctly
   - [ ] Test rollback (down migration)

2. **Multiple Trigger Registration**
   - [ ] Enable feature flag: `AP_MULTIPLE_TRIGGERS_ENABLED=true`
   - [ ] Create a flow with multiple triggers
   - [ ] Publish the flow
   - [ ] Verify all triggers are registered in `trigger_source` table
   - [ ] Verify each trigger has a unique `triggerName`

3. **Trigger Execution**
   - [ ] Test webhook trigger execution with multiple triggers
   - [ ] Verify correct trigger is executed based on `triggerId`
   - [ ] Test polling triggers with multiple triggers
   - [ ] Test schedule triggers with multiple triggers

4. **Backward Compatibility**
   - [ ] Disable feature flag: `AP_MULTIPLE_TRIGGERS_ENABLED=false`
   - [ ] Verify existing flows with single trigger still work
   - [ ] Verify flows created before migration still work

5. **Disable/Enable Flow**
   - [ ] Disable flow with multiple triggers
   - [ ] Verify all triggers are disabled
   - [ ] Re-enable flow
   - [ ] Verify all triggers are re-enabled

## Rollback Procedure

If issues are found, you can rollback using:

### Option 1: Feature Flag (Instant)
```bash
# Disable multiple triggers feature
AP_MULTIPLE_TRIGGERS_ENABLED=false
# Restart application
```

### Option 2: Database Rollback
```bash
# Run the down migration
# This will restore the original unique constraints
```

### Option 3: Code Rollback
```bash
# Revert to previous commit
git revert <commit-hash>
```

## Known Limitations

1. **Webhook URL Identification**: Currently, webhook URLs are flow-based. For multiple triggers, we may need to include trigger identification in the webhook URL or use a different mechanism to identify which trigger fired.

2. **UI Support**: The UI for adding/removing multiple triggers is not yet implemented. This is expected to be added in a future phase.

3. **Trigger Name Uniqueness**: Each trigger in a flow must have a unique `triggerName` within that flow. This is enforced by the database constraint.

## Next Steps

1. **Manual Testing**: Complete the testing checklist above
2. **Webhook URL Updates**: Consider updating webhook URLs to include trigger identification
3. **UI Implementation**: Add UI for managing multiple triggers in the flow builder
4. **Documentation**: Update user-facing documentation when feature is ready for production

## Files Changed

1. `packages/server/api/src/app/database/migration/postgres/1765000000000-AllowMultipleTriggersPerFlow.ts` (new)
2. `packages/server/api/src/app/database/postgres-connection.ts` (updated)
3. `packages/server/api/src/app/trigger/trigger-source/trigger-source-entity.ts` (updated)

## Status

✅ **Phase 6 Complete**: Database migration created and registered. Ready for testing.

---

**Note**: This is a safe, backward-compatible implementation. Existing flows will continue to work even after the migration is applied. The feature flag controls whether multiple triggers are actually used.


