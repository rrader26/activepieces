# Node Integration Plan: N8N and Activepieces

## Overview
This document outlines the plan to integrate N8N and Activepieces nodes into the Flobyte canvas, making them available in the node selector and ensuring they work properly.

## Current Status

### ✅ Completed
1. **Activepieces Triggers**: Already integrated and working
   - Triggers are loaded via `stepsHooks.useAllStepsMetadata({ type: 'trigger' })`
   - Bundled by piece (e.g., all schedule triggers in one node)
   - Can be configured and tested

2. **Flobyte Nodes**: Already integrated
   - Loaded from `flowise-components` package
   - Available in node palette
   - Can be executed

### 🚧 In Progress
1. **Activepieces Actions**: Partially implemented
   - ✅ Actions loaded in node palette
   - ✅ Actions appear in node selector
   - ⏳ Action configuration UI
   - ⏳ Action execution in Flobyte execution service

### 📋 TODO
1. **N8N Nodes**: Not yet started
   - Research N8N node structure
   - Create N8N node adapter
   - Load N8N nodes into Flobyte node pool
   - Implement N8N node execution

## Implementation Details

### Activepieces Actions Integration

#### Frontend (✅ Completed)
- **Node Palette** (`node-palette.tsx`):
  - Loads actions using `stepsHooks.useAllStepsMetadata({ type: 'action' })`
  - Converts actions to node format (one node per action)
  - Groups actions by piece category
  - Displays actions in the node selector

- **Node Selection** (`flobyte/[id]/index.tsx`):
  - Handles Activepieces action node creation
  - Stores `pieceName`, `pieceVersion`, `actionName` in node data
  - Sets up input/output anchors for actions

#### Backend (⏳ TODO)
- **Node Settings** (`flobyte-node-settings.tsx`):
  - Need to detect Activepieces actions (similar to triggers)
  - Load action properties from piece metadata
  - Render action configuration using Activepieces property components
  - Support action testing

- **Execution Service** (`flobyte-execution-service.ts`):
  - Detect Activepieces action nodes (check for `actionName` in node data)
  - Create temporary Activepieces flow with the action
  - Execute action using Activepieces execution engine
  - Return output to Flobyte data stream

### N8N Nodes Integration

#### Research Phase
1. **Analyze N8N Node Structure**:
   - Location: `n8n-master/packages/nodes-base/nodes/`
   - Node format: JSON schema + TypeScript class
   - Execution model: Node execution context
   - Credentials: OAuth, API keys, etc.

2. **License Considerations**:
   - N8N uses Sustainable Use License (SUL)
   - Cannot use N8N core code directly
   - Options:
     a. **Recreate connectors** (recommended): Study N8N patterns, recreate as Flobyte nodes
     b. **Adapter approach**: Create wrapper that converts N8N nodes to Flobyte format
     c. **API approach**: Use N8N as a service (not ideal)

#### Implementation Options

**Option A: Recreate N8N Connectors (Recommended)**
- **Pros**:
  - No license issues
  - Full control
  - Native Flobyte integration
- **Cons**:
  - Significant effort (400+ connectors)
  - Need to maintain updates
- **Timeline**: 6-9 months for full coverage

**Option B: N8N Node Adapter**
- **Pros**:
  - Faster implementation
  - Can leverage existing N8N nodes
- **Cons**:
  - License risk (using N8N code)
  - May need N8N runtime
  - Complex integration
- **Timeline**: 2-3 months

**Option C: Hybrid Approach**
- Start with adapter for popular nodes
- Gradually recreate as Flobyte nodes
- Best of both worlds

## Next Steps

### Immediate (Activepieces Actions)
1. ✅ Load actions in node palette
2. ✅ Display actions in node selector
3. ⏳ Update `FlobyteNodeSettings` to handle actions
4. ⏳ Update `FlobyteExecutionService` to execute actions
5. ⏳ Test action execution end-to-end

### Short-term (N8N Research)
1. Analyze N8N node structure
2. Identify most popular N8N nodes
3. Create proof-of-concept adapter
4. Evaluate license implications
5. Decide on implementation approach

### Long-term (N8N Integration)
1. Implement chosen approach (adapter or recreation)
2. Add N8N nodes to Flobyte node pool
3. Implement N8N node execution
4. Test and validate
5. Document integration

## Files to Modify

### Activepieces Actions
- ✅ `packages/react-ui/src/features/flobyte/components/node-palette.tsx`
- ✅ `packages/react-ui/src/app/routes/flobyte/[id]/index.tsx`
- ⏳ `packages/react-ui/src/features/flobyte/components/flobyte-node-settings.tsx`
- ⏳ `packages/server/api/src/app/flobyte/services/flobyte-execution-service.ts`

### N8N Nodes (Future)
- `packages/server/api/src/app/flobyte/services/n8n-node-adapter.ts` (new)
- `packages/server/api/src/app/flobyte/services/flobyte-nodes-pool.ts`
- `packages/server/api/src/app/flobyte/services/flobyte-execution-service.ts`
- `packages/react-ui/src/features/flobyte/components/node-palette.tsx`

## Testing Strategy

### Activepieces Actions
1. Unit tests for action node creation
2. Integration tests for action configuration
3. End-to-end tests for action execution
4. Test with various action types (API calls, data transformations, etc.)

### N8N Nodes
1. Test adapter/converter
2. Test node loading
3. Test node execution
4. Test credential handling
5. Performance testing

## Notes

- Activepieces actions are now visible in the node palette
- Actions are grouped by piece category
- Each action gets its own node (unlike triggers which are bundled)
- Next: Implement action configuration and execution

