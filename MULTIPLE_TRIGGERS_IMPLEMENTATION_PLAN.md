# Multiple Triggers Implementation Plan

## Overview

This document outlines the implementation plan for supporting multiple triggers in a single flow, similar to N8N's architecture. This is a **significant architectural change** that affects the core flow execution engine, data model, UI, and trigger handling.

## Current Architecture (Single Trigger)

### Current Structure
- **FlowVersion** has a single `trigger: FlowTrigger` property
- Flow execution starts from one trigger: `trigger -> nextAction -> nextAction...`
- Top-down execution model
- Each flow has exactly one entry point

### Current Flow Structure
```typescript
FlowVersion {
  trigger: FlowTrigger {
    type: 'PIECE_TRIGGER' | 'EMPTY_TRIGGER' | 'WEBHOOK'
    nextAction: FlowAction | null
    // ... trigger settings
  }
}
```

## Target Architecture (Multiple Triggers)

### N8N Model
- Multiple trigger nodes can exist in a single workflow
- Each trigger can independently start workflow execution
- Triggers are treated as first-class nodes (not special entry points)
- Execution can start from any trigger node
- Multiple execution paths can run simultaneously

### Proposed Structure
```typescript
FlowVersion {
  triggers: FlowTrigger[]  // Array instead of single trigger
  // OR
  rootNodes: FlowNode[]     // Triggers are nodes like actions
  // ...
}
```

## Implementation Complexity Assessment

### Difficulty: **HIGH** ⚠️

This is a **core architectural change** affecting:
1. **Data Model** (Database schema, TypeScript types)
2. **Execution Engine** (How flows start and execute)
3. **UI/UX** (Flow builder canvas, trigger placement)
4. **Trigger Registration** (Webhooks, polling, schedules)
5. **Flow Validation** (Ensuring valid flow structure)
6. **Migration** (Converting existing flows)

## Required Changes

### 1. Data Model Changes

#### A. FlowVersion Schema
**File**: `packages/shared/src/lib/flows/flow-version.ts`

**Current**:
```typescript
trigger: FlowTrigger
```

**Proposed**:
```typescript
triggers: Type.Array(FlowTrigger)  // Multiple triggers
// OR
rootNodes: Type.Array(FlowNode)     // Triggers as nodes
```

**Migration Strategy**:
- Create migration to convert `trigger` → `triggers: [trigger]`
- Support both formats during transition period
- Update all existing flows

#### B. Database Migration
- Add `triggers` column (JSONB array)
- Migrate existing `trigger` data to `triggers` array
- Update indexes if needed

### 2. Execution Engine Changes

#### A. Flow Executor
**File**: `packages/engine/src/lib/handler/flow-executor.ts`

**Current**:
```typescript
async executeFromTrigger({ executionState, constants, input }) {
    const trigger = input.flowVersion.trigger  // Single trigger
    // Execute from trigger
}
```

**Proposed**:
```typescript
async executeFromTrigger({ executionState, constants, input, triggerId }) {
    const trigger = input.flowVersion.triggers.find(t => t.id === triggerId)
    // Execute from specific trigger
}

// OR execute from all matching triggers
async executeFromTriggers({ executionState, constants, input, eventType }) {
    const matchingTriggers = input.flowVersion.triggers.filter(/* match event */)
    // Execute from all matching triggers in parallel
}
```

#### B. Trigger Execution
**File**: `packages/engine/src/lib/helper/trigger-helper.ts`

- Update to handle array of triggers
- Each trigger needs unique identifier
- Support parallel trigger execution

#### C. Flow Run Service
**File**: `packages/server/api/src/app/flows/flow-run/flow-run-service.ts`

- Update `start()` method to accept `triggerId` parameter
- Handle multiple trigger sources
- Track which trigger started each run

### 3. UI/UX Changes

#### A. Flow Builder Canvas
**Files**: 
- `packages/react-ui/src/app/builder/`
- Flow canvas components

**Changes**:
- Allow multiple trigger nodes on canvas
- Remove "single trigger" restriction
- Update drag-and-drop to allow multiple triggers
- Visual distinction for trigger nodes

#### B. Trigger Configuration
- Update trigger properties panel
- Add trigger ID/name for identification
- Support trigger-specific settings

#### C. Flow Structure Validation
- Update validation to allow multiple root nodes
- Ensure triggers can connect to actions
- Validate no circular dependencies

### 4. Trigger Registration Changes

#### A. Webhook Triggers
**Files**:
- `packages/server/api/src/app/webhooks/`
- Trigger source management

**Changes**:
- Register webhooks for each trigger separately
- Track which trigger each webhook belongs to
- Handle webhook routing to correct trigger

#### B. Polling Triggers
- Schedule polling for each trigger independently
- Track polling state per trigger

#### C. Schedule Triggers
- Support multiple schedules per flow
- Each trigger can have its own schedule

### 5. Flow Operations Changes

#### A. Add/Update/Delete Trigger
**File**: `packages/shared/src/lib/flows/operations/update-trigger.ts`

**Changes**:
- Support adding multiple triggers
- Update specific trigger by ID
- Delete specific trigger
- Maintain trigger order/priority

#### B. Flow Structure Utilities
**File**: `packages/shared/src/lib/flows/util/flow-structure-util.ts`

**Changes**:
- Update `getAllSteps()` to handle multiple triggers
- Update path finding for multiple entry points
- Update validation logic

### 6. API Changes

#### A. Flow Version API
**Files**:
- `packages/server/api/src/app/flows/flow-version/`

**Changes**:
- Update create/update endpoints
- Support `triggers` array in requests
- Maintain backward compatibility

#### B. Flow Execution API
- Update execution endpoints to accept `triggerId`
- Support executing from specific trigger

## Implementation Phases

### Phase 1: Foundation (Data Model)
1. ✅ Create new `triggers` field in FlowVersion
2. ✅ Database migration
3. ✅ TypeScript type updates
4. ✅ Backward compatibility layer

### Phase 2: Execution Engine
1. ✅ Update flow executor for multiple triggers
2. ✅ Update trigger helper
3. ✅ Update flow run service
4. ✅ Testing with multiple triggers

### Phase 3: UI/UX
1. ✅ Update flow builder canvas
2. ✅ Allow multiple trigger nodes
3. ✅ Update trigger configuration UI
4. ✅ Update flow validation

### Phase 4: Trigger Registration
1. ✅ Update webhook registration
2. ✅ Update polling/schedule triggers
3. ✅ Update trigger source tracking

### Phase 5: Migration & Testing
1. ✅ Migrate existing flows
2. ✅ Comprehensive testing
3. ✅ Performance testing
4. ✅ Documentation

## Alternative Approaches

### Option 1: Triggers as Array (Recommended)
- Change `trigger` → `triggers: FlowTrigger[]`
- Each trigger has unique ID
- Execution can start from any trigger
- **Pros**: Clean, matches N8N model
- **Cons**: Requires full refactor

### Option 2: Triggers as Root Nodes
- Make triggers first-class nodes (like actions)
- Use `rootNodes: FlowNode[]` instead of special trigger
- **Pros**: More flexible, unified node model
- **Cons**: More complex, breaks current model

### Option 3: Hybrid Approach
- Keep single `trigger` for backward compatibility
- Add `additionalTriggers: FlowTrigger[]` for new triggers
- Gradually migrate
- **Pros**: Easier migration
- **Cons**: Technical debt, confusing API

## Estimated Effort

- **Data Model Changes**: 2-3 days
- **Execution Engine**: 5-7 days
- **UI/UX Changes**: 7-10 days
- **Trigger Registration**: 3-5 days
- **Testing & Migration**: 5-7 days
- **Total**: ~22-32 days (1-1.5 months)

## Risks & Considerations

1. **Breaking Changes**: Existing flows need migration
2. **Performance**: Multiple triggers = more webhook/polling overhead
3. **Complexity**: More complex flow validation and execution
4. **Testing**: Need comprehensive test coverage
5. **Documentation**: Update all flow-related docs

## Recommendation

**Start with Option 1 (Triggers as Array)** - It's the cleanest approach and most similar to N8N. Implement in phases, starting with data model and execution engine, then UI.

## Next Steps

1. Review and approve this plan
2. Create detailed technical specifications
3. Set up feature branch
4. Begin Phase 1 implementation
5. Regular progress reviews


