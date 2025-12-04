# N8N Node Compatibility Strategy

## Overview

This document outlines the strategy to ensure N8N template compatibility and guarantee that Activepieces nodes have proper input/output handlers for connecting to other nodes.

## Problem Statement

1. **N8N Template Conversion**: When users paste N8N templates, we need to ensure all nodes can be converted
2. **Activepieces Node Connections**: Activepieces nodes need proper input/output handles to connect in the Flobyte canvas

## Solution Architecture

### 1. N8N Node Mapping System

**Location**: `packages/server/api/src/app/flobyte/services/n8n-node-mapper.ts`

**Purpose**: Maps N8N node types to our node types (Flobyte/Activepieces)

**How It Works**:
- Registry of N8N node types → Our node types
- Conversion strategies: `exact`, `similar`, `placeholder`, `custom`
- Priority list of most commonly used N8N nodes

**Example Mapping**:
```typescript
'n8n-nodes-base.webhook': {
    n8nNodeType: 'n8n-nodes-base.webhook',
    activepiecesPiece: '@activepieces/piece-webhook',
    activepiecesTrigger: 'webhook',
    conversionStrategy: 'exact',
}
```

### 2. Template Converter Service

**Location**: `packages/server/api/src/app/flobyte/services/n8n-template-converter.ts`

**Purpose**: Converts N8N workflow JSON to Flobyte flow format

**Features**:
- Node conversion with mapping
- Connection/edge conversion
- Expression translation (N8N `{{ $json.field }}` → Flobyte `{{ nodeId.output.field }}`)
- Placeholder nodes for unsupported types
- Missing node detection and reporting

### 3. Node Compatibility Guarantee

**Strategy**: Three-tier approach

#### Tier 1: Exact Matches (Immediate)
- Nodes that map directly to Activepieces pieces
- Examples: Webhook, Schedule, Google Sheets, Slack

#### Tier 2: Similar Matches (Quick Implementation)
- Nodes that can be mapped with minor adjustments
- Examples: HTTP Request → Activepieces HTTP action

#### Tier 3: Placeholder Nodes (Graceful Degradation)
- Unsupported nodes become placeholders
- User can see what's missing
- System tracks missing nodes for prioritization

### 4. Activepieces Node Handler System

**Current Implementation**:
- ✅ Triggers: Have output handles (no inputs needed)
- ✅ Actions: Have input and output handles
- ⚠️ Issue: Some nodes may not show handles correctly

**Solution**: Ensure all Activepieces nodes have explicit handlers

#### For Triggers:
```typescript
inputAnchors: [], // Triggers don't have inputs
outputAnchors: [{ name: 'output', label: 'Output', type: 'string' }]
```

#### For Actions:
```typescript
inputAnchors: [{ name: 'input', label: 'Input', type: 'string' }]
outputAnchors: [{ name: 'output', label: 'Output', type: 'string' }]
```

## Implementation Plan

### Phase 1: Node Mapping Registry (Week 1-2)

**Tasks**:
1. ✅ Create `n8n-node-mapper.ts` with initial mappings
2. ✅ Create `n8n-template-converter.ts` service
3. ⏳ Add mappings for top 50 N8N nodes
4. ⏳ Test with sample N8N templates

**Deliverables**:
- Node mapping registry with 50+ mappings
- Template converter service
- API endpoint for template conversion

### Phase 2: Activepieces Handler Fixes (Week 2-3)

**Tasks**:
1. ✅ Fix `flobyte-node.tsx` to show input handles for actions
2. ✅ Ensure all Activepieces nodes have explicit handlers
3. ⏳ Test node connections in canvas
4. ⏳ Verify data flow between nodes

**Deliverables**:
- All Activepieces nodes have proper input/output handles
- Nodes can connect in canvas
- Data flows correctly between nodes

### Phase 3: Template Import UI (Week 3-4)

**Tasks**:
1. ⏳ Create template import dialog
2. ⏳ Show conversion warnings/missing nodes
3. ⏳ Allow user to review before importing
4. ⏳ Handle placeholder nodes gracefully

**Deliverables**:
- Template import UI
- Conversion preview
- Missing node warnings

### Phase 4: Incremental Node Implementation (Ongoing)

**Tasks**:
1. ⏳ Track missing nodes from template imports
2. ⏳ Prioritize by usage frequency
3. ⏳ Implement connectors incrementally
4. ⏳ Update mappings as nodes are added

**Deliverables**:
- Missing node tracking system
- Priority queue for implementation
- Regular updates to mapping registry

## Node Handler Guarantees

### Activepieces Triggers
- **Inputs**: None (triggers are entry points)
- **Outputs**: Always 1 output handle (`output`)
- **Connection**: Can connect to actions or other nodes

### Activepieces Actions
- **Inputs**: Always 1 input handle (`input`)
- **Outputs**: Always 1 output handle (`output`)
- **Connection**: Can receive from triggers/actions, can connect to other actions

### Flobyte Nodes
- **Inputs**: Based on `inputAnchors` from node definition (default: 1 if not specified)
- **Outputs**: Based on `outputAnchors` from node definition (default: 1 if not specified)
- **Connection**: Flexible based on node type

## Testing Strategy

### Template Conversion Tests
1. Convert sample N8N templates
2. Verify all nodes are mapped or have placeholders
3. Check connections are preserved
4. Validate expression translation

### Node Connection Tests
1. Test trigger → action connection
2. Test action → action connection
3. Test multiple inputs/outputs
4. Test data flow through connections

### Missing Node Detection
1. Import template with unsupported nodes
2. Verify placeholders are created
3. Check missing node list is generated
4. Confirm user can see what's missing

## Next Steps

1. **Immediate**: Fix Activepieces node handlers (in progress)
2. **Short-term**: Add template converter API endpoint
3. **Medium-term**: Build template import UI
4. **Long-term**: Implement missing nodes incrementally

## Files Created

- `packages/server/api/src/app/flobyte/services/n8n-node-mapper.ts` - Node mapping registry
- `packages/server/api/src/app/flobyte/services/n8n-template-converter.ts` - Template converter
- `N8N_NODE_COMPATIBILITY_STRATEGY.md` - This document

## Files Modified

- `packages/react-ui/src/features/flobyte/components/flobyte-node.tsx` - Fixed input handlers for Activepieces actions
- `packages/react-ui/src/app/routes/flobyte/[id]/index.tsx` - Ensured handlers are set for all Activepieces nodes

