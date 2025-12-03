# Multiple Triggers - Safe Implementation with Rollback

## Strategy: Feature Flag + Backward Compatibility

This plan ensures we can implement multiple triggers safely with easy rollback capability.

---

## Core Principles

1. **Feature Flag**: Control via environment variable
2. **Backward Compatible**: Support both single and multiple triggers
3. **Gradual Migration**: Migrate flows incrementally
4. **Easy Rollback**: Disable feature flag to revert instantly
5. **No Breaking Changes**: Existing flows continue to work

---

## Implementation Approach

### Phase 1: Feature Flag Infrastructure (Day 1)

#### A. Add Feature Flag
**File**: `packages/shared/src/lib/flag/flag.ts`

```typescript
export enum ApFlagId {
    // ... existing flags
    MULTIPLE_TRIGGERS_ENABLED = 'MULTIPLE_TRIGGERS_ENABLED',
}
```

#### B. Add Environment Variable
**File**: `packages/server/api/src/app/helper/system/system.ts`

```typescript
[AppSystemProp.MULTIPLE_TRIGGERS_ENABLED]: 'false', // Default: disabled
```

#### C. Helper Function
**File**: `packages/shared/src/lib/flows/util/flow-feature-flags.ts` (new)

```typescript
export const flowFeatureFlags = {
    isMultipleTriggersEnabled(platformId?: string): boolean {
        // Check feature flag
        // Can be platform-specific or global
        return system.getBoolean(AppSystemProp.MULTIPLE_TRIGGERS_ENABLED) ?? false
    }
}
```

---

### Phase 2: Data Model with Compatibility Layer (Days 2-4)

#### A. Extend FlowVersion Schema (Backward Compatible)

**File**: `packages/shared/src/lib/flows/flow-version.ts`

```typescript
export const FlowVersion = Type.Object({
    ...BaseModelSchema,
    flowId: Type.String(),
    displayName: Type.String(),
    
    // OLD: Single trigger (keep for backward compatibility)
    trigger: Type.Optional(FlowTrigger),
    
    // NEW: Multiple triggers (only used when feature flag enabled)
    triggers: Type.Optional(Type.Array(FlowTrigger)),
    
    // ... rest of schema
})
```

#### B. Compatibility Helper Functions

**File**: `packages/shared/src/lib/flows/util/trigger-compatibility.ts` (new)

```typescript
export const triggerCompatibility = {
    /**
     * Get triggers array - supports both old and new format
     */
    getTriggers(flowVersion: FlowVersion): FlowTrigger[] {
        // If feature flag disabled, use single trigger
        if (!flowFeatureFlags.isMultipleTriggersEnabled()) {
            return flowVersion.trigger ? [flowVersion.trigger] : []
        }
        
        // If feature flag enabled, prefer triggers array
        if (flowVersion.triggers && flowVersion.triggers.length > 0) {
            return flowVersion.triggers
        }
        
        // Fallback to single trigger for backward compatibility
        return flowVersion.trigger ? [flowVersion.trigger] : []
    },
    
    /**
     * Get primary trigger (for backward compatibility)
     */
    getPrimaryTrigger(flowVersion: FlowVersion): FlowTrigger | null {
        const triggers = this.getTriggers(flowVersion)
        return triggers[0] || null
    },
    
    /**
     * Check if flow uses multiple triggers
     */
    hasMultipleTriggers(flowVersion: FlowVersion): boolean {
        if (!flowFeatureFlags.isMultipleTriggersEnabled()) {
            return false
        }
        return (flowVersion.triggers?.length ?? 0) > 1
    },
    
    /**
     * Normalize flow version (convert old format to new if needed)
     */
    normalizeFlowVersion(flowVersion: FlowVersion): FlowVersion {
        // If feature flag disabled, ensure single trigger format
        if (!flowFeatureFlags.isMultipleTriggersEnabled()) {
            if (flowVersion.triggers && flowVersion.triggers.length > 0) {
                return {
                    ...flowVersion,
                    trigger: flowVersion.triggers[0],
                    triggers: undefined,
                }
            }
            return flowVersion
        }
        
        // If feature flag enabled, ensure triggers array exists
        if (!flowVersion.triggers && flowVersion.trigger) {
            return {
                ...flowVersion,
                triggers: [flowVersion.trigger],
                trigger: undefined, // Optional: can keep both
            }
        }
        
        return flowVersion
    }
}
```

---

### Phase 3: Execution Engine Updates (Days 5-8)

#### A. Update Flow Executor (Backward Compatible)

**File**: `packages/engine/src/lib/handler/flow-executor.ts`

```typescript
export const flowExecutor = {
    async executeFromTrigger({ executionState, constants, input, triggerId }: {
        executionState: FlowExecutorContext
        constants: EngineConstants
        input: ExecuteFlowOperation
        triggerId?: string // Optional: which trigger to execute from
    }): Promise<FlowExecutorContext> {
        // Get triggers using compatibility helper
        const triggers = triggerCompatibility.getTriggers(input.flowVersion)
        
        // If feature flag disabled or single trigger, use old behavior
        if (!flowFeatureFlags.isMultipleTriggersEnabled() || triggers.length === 1) {
            const trigger = triggers[0]
            if (input.executionType === ExecutionType.BEGIN) {
                await triggerHelper.executeOnStart(trigger, constants, input.triggerPayload)
            }
            return flowExecutor.execute({
                action: trigger.nextAction,
                executionState,
                constants,
            })
        }
        
        // Multiple triggers: execute from specific trigger
        const trigger = triggerId 
            ? triggers.find(t => t.id === triggerId) || triggers[0]
            : triggers[0]
            
        if (input.executionType === ExecutionType.BEGIN) {
            await triggerHelper.executeOnStart(trigger, constants, input.triggerPayload)
        }
        return flowExecutor.execute({
            action: trigger.nextAction,
            executionState,
            constants,
        })
    },
    // ... rest of executor
}
```

#### B. Update Flow Run Service

**File**: `packages/server/api/src/app/flows/flow-run/flow-run-service.ts`

```typescript
async start({
    flowId,
    payload,
    executeTrigger,
    executionType,
    triggerId, // NEW: Optional trigger ID
    // ... other params
}: StartParams): Promise<FlowRun> {
    // Normalize flow version
    const flowVersion = triggerCompatibility.normalizeFlowVersion(flowVersion)
    
    // If multiple triggers enabled and triggerId provided, use it
    // Otherwise, use primary trigger (backward compatible)
    
    // ... rest of start logic
}
```

---

### Phase 4: UI Updates with Feature Flag (Days 9-15)

#### A. Flow Builder Canvas

**File**: `packages/react-ui/src/app/builder/`

```typescript
// Check feature flag
const multipleTriggersEnabled = useFeatureFlag('MULTIPLE_TRIGGERS_ENABLED')

// If disabled, show single trigger (current behavior)
// If enabled, allow multiple trigger nodes
```

#### B. Trigger Configuration

- When feature flag disabled: Single trigger UI (current)
- When feature flag enabled: Multiple triggers UI (new)

---

### Phase 5: Trigger Registration Updates (Days 16-20)

#### A. Webhook Registration

**File**: `packages/server/api/src/app/webhooks/`

```typescript
// Register webhooks for each trigger separately
// Track which trigger each webhook belongs to
```

#### B. Polling/Schedule Triggers

- Support multiple polling triggers per flow
- Each trigger has its own schedule

---

### Phase 6: Migration & Testing (Days 21-25)

#### A. Database Migration

```typescript
// Migration that:
// 1. Adds `triggers` column (nullable)
// 2. Migrates existing `trigger` → `triggers: [trigger]`
// 3. Keeps `trigger` column for backward compatibility
```

#### B. Testing Strategy

1. **Unit Tests**: Test compatibility helpers
2. **Integration Tests**: Test execution with both formats
3. **Migration Tests**: Test flow migration
4. **Rollback Tests**: Test disabling feature flag

---

## Rollback Strategy

### Instant Rollback (Feature Flag)

```bash
# Disable multiple triggers
AP_MULTIPLE_TRIGGERS_ENABLED=false

# Restart application
# All flows revert to single trigger behavior
```

### Database Rollback (If Needed)

```sql
-- Migration rollback
-- Revert triggers array back to single trigger
UPDATE flow_version 
SET trigger = triggers[1], triggers = NULL
WHERE triggers IS NOT NULL;
```

### Code Rollback (Git)

```bash
# Revert to previous commit
git revert <commit-hash>

# Or create rollback branch
git checkout -b rollback-multiple-triggers
git revert <feature-branch>
```

---

## Safety Measures

### 1. Feature Flag Checkpoints

Add feature flag checks at critical points:
- Flow execution
- Flow validation
- UI rendering
- API endpoints

### 2. Validation

```typescript
function validateFlowVersion(flowVersion: FlowVersion): ValidationResult {
    const triggers = triggerCompatibility.getTriggers(flowVersion)
    
    // If feature flag disabled, ensure only one trigger
    if (!flowFeatureFlags.isMultipleTriggersEnabled() && triggers.length > 1) {
        return { valid: false, error: 'Multiple triggers not enabled' }
    }
    
    // Validate each trigger
    // ...
}
```

### 3. Monitoring

- Log when multiple triggers are used
- Monitor execution performance
- Track errors related to multiple triggers

### 4. Gradual Rollout

1. **Internal Testing**: Enable for test platform only
2. **Beta Users**: Enable for specific platforms
3. **Full Rollout**: Enable globally

---

## Implementation Checklist

### Phase 1: Foundation
- [ ] Add feature flag enum
- [ ] Add environment variable
- [ ] Create compatibility helper functions
- [ ] Add feature flag checks

### Phase 2: Data Model
- [ ] Extend FlowVersion schema (backward compatible)
- [ ] Create database migration
- [ ] Update TypeScript types
- [ ] Test backward compatibility

### Phase 3: Execution Engine
- [ ] Update flow executor
- [ ] Update trigger helper
- [ ] Update flow run service
- [ ] Test execution with both formats

### Phase 4: UI
- [ ] Add feature flag check in UI
- [ ] Update flow builder canvas
- [ ] Update trigger configuration
- [ ] Test UI with feature flag on/off

### Phase 5: Trigger Registration
- [ ] Update webhook registration
- [ ] Update polling triggers
- [ ] Update schedule triggers
- [ ] Test trigger registration

### Phase 6: Migration & Testing
- [ ] Create migration script
- [ ] Test migration
- [ ] Test rollback
- [ ] Performance testing
- [ ] Documentation

---

## Testing Plan

### Unit Tests
- Compatibility helper functions
- Feature flag checks
- Flow version normalization

### Integration Tests
- Flow execution with single trigger (old format)
- Flow execution with multiple triggers (new format)
- Flow execution with feature flag disabled
- Flow execution with feature flag enabled

### Migration Tests
- Migrate single trigger → multiple triggers
- Rollback multiple triggers → single trigger
- Preserve flow functionality during migration

### Performance Tests
- Execution time with multiple triggers
- Webhook registration overhead
- Database query performance

---

## Rollback Procedure

### Step 1: Disable Feature Flag
```bash
AP_MULTIPLE_TRIGGERS_ENABLED=false
```

### Step 2: Restart Application
```bash
npm run start:api
```

### Step 3: Verify
- All flows use single trigger
- No errors in logs
- Existing flows work correctly

### Step 4: If Database Rollback Needed
```sql
-- Run rollback migration
-- Revert triggers array to single trigger
```

---

## Success Criteria

1. ✅ Feature flag can be toggled without breaking existing flows
2. ✅ Existing flows continue to work (backward compatible)
3. ✅ New flows can use multiple triggers when enabled
4. ✅ Rollback is instant and safe
5. ✅ No data loss during rollback
6. ✅ Performance is acceptable

---

## Timeline

- **Phase 1-2**: 4 days (Foundation + Data Model)
- **Phase 3**: 4 days (Execution Engine)
- **Phase 4**: 7 days (UI)
- **Phase 5**: 5 days (Trigger Registration)
- **Phase 6**: 5 days (Migration & Testing)
- **Total**: ~25 days (5 weeks)

---

## Risk Mitigation

1. **Feature Flag**: Always have escape hatch
2. **Backward Compatibility**: Never break existing flows
3. **Gradual Rollout**: Test with small group first
4. **Monitoring**: Watch for errors/performance issues
5. **Documentation**: Document all changes
6. **Testing**: Comprehensive test coverage

---

## Next Steps

1. Review and approve this plan
2. Create feature branch: `feature/multiple-triggers-safe`
3. Start Phase 1 (Feature Flag Infrastructure)
4. Regular progress reviews
5. Test with feature flag disabled first
6. Enable for testing when ready


