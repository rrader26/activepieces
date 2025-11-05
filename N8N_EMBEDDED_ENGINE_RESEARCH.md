# N8N Embedded Engine Integration Research

## Question
Can we embed N8N's execution engine and nodes directly into ActivePieces to create a hybrid platform that can execute both ActivePieces flows and N8N workflows natively?

## Executive Summary

**Short Answer**: ⚠️ **Technically Possible, But Legally and Architecturally Complex**

While technically feasible, this approach faces significant challenges:
1. **Licensing**: N8N's Sustainable Use License (SUL) has commercial restrictions
2. **Architecture**: Two fundamentally different execution engines
3. **Maintenance**: Dual engine complexity
4. **User Experience**: Confusion between two paradigms

## Licensing Analysis

### N8N's License
- **License Type**: Sustainable Use License (SUL)
- **NOT Standard Open Source**: Unlike MIT/Apache, SUL has commercial restrictions
- **Key Restrictions**:
  - Limits on commercial use
  - May require commercial license for embedding
  - Restrictions on SaaS/commercial distribution

### ActivePieces License
- Need to check current license (likely MIT or Apache)
- Must be compatible with N8N's SUL restrictions

### Legal Implications
⚠️ **Embedding N8N's engine in ActivePieces would likely require**:
- Commercial license from N8N for embedding
- Legal review of license compatibility
- Potential revenue sharing agreements
- Compliance with SUL restrictions

**Recommendation**: Consult with legal counsel before proceeding.

## Architecture Analysis

### ActivePieces Execution Engine

**Structure**:
- **Engine Package**: `packages/engine/`
- **Worker Package**: `packages/server/worker/`
- **Execution Model**: Tree-based sequential execution
  - Trigger → Actions (linked via `nextAction`)
  - Executors: `pieceExecutor`, `codeExecutor`, `loopExecutor`, `routerExecutor`
  - Flow execution context maintains state

**Key Components**:
```typescript
// Flow Executor
flowExecutor.execute({
  action: FlowAction,
  executionState: FlowExecutorContext,
  constants: EngineConstants
})

// Piece Executor
pieceExecutor.handle({
  action: PieceAction,
  executionState: FlowExecutorContext,
  constants: EngineConstants
})
```

### N8N Execution Engine

**Structure** (based on research):
- **Node-based graph execution**
- **Workflow Executor**: Executes nodes based on connections
- **Node Execution**: Each node type has its own executor
- **Data Flow**: Data passes through connections between nodes

**Key Differences**:
| Aspect | ActivePieces | N8N |
|--------|--------------|-----|
| **Structure** | Tree (trigger → actions) | Graph (nodes + connections) |
| **Execution** | Sequential (nextAction chain) | Event-driven (node connections) |
| **State** | Single execution context | Node-level state |
| **Branching** | Router with children | Multiple output connections |

## Technical Feasibility

### Option 1: Dual Engine Architecture

**Approach**: Run both engines side-by-side

**Implementation**:
```
┌─────────────────────────────────────┐
│     ActivePieces Platform          │
├─────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐ │
│  │ AP Engine    │  │ N8N Engine   │ │
│  │ (Tree-based) │  │ (Graph-based)│ │
│  └──────────────┘  └──────────────┘ │
│         │                  │         │
│         └────────┬─────────┘         │
│                  │                   │
│         ┌────────▼─────────┐         │
│         │  Unified API     │         │
│         └──────────────────┘         │
└─────────────────────────────────────┘
```

**Requirements**:
1. **N8N Engine Integration**
   - Import N8N's workflow-executor package
   - Set up N8N's node registry
   - Configure N8N's execution context

2. **Flow Type Detection**
   - Detect if flow is ActivePieces or N8N format
   - Route to appropriate engine

3. **Unified Storage**
   - Store both flow types in database
   - Unified UI for both types

4. **Execution Routing**
   ```typescript
   if (flow.type === 'activepieces') {
     return activepiecesEngine.execute(flow)
   } else if (flow.type === 'n8n') {
     return n8nEngine.execute(flow)
   }
   ```

**Complexity**: ⚠️ **Very High**
- Two separate execution engines
- Different state management
- Different error handling
- Different data formats
- Dual maintenance burden

### Option 2: N8N Node Wrapper

**Approach**: Wrap N8N nodes as ActivePieces pieces

**Implementation**:
```typescript
// N8N Node as ActivePieces Piece
const n8nNodePiece = createPiece({
  name: '@activepieces/piece-n8n-node',
  displayName: 'N8N Node',
  actions: [
    createAction({
      name: 'execute_n8n_node',
      displayName: 'Execute N8N Node',
      props: {
        nodeType: Property.StaticDropdown({
          displayName: 'Node Type',
          options: {
            options: Object.keys(n8nNodes)
          }
        }),
        nodeConfig: Property.Json({
          displayName: 'Node Configuration'
        })
      },
      async run(context) {
        const n8nNode = n8nNodes[context.propsValue.nodeType]
        return await n8nNode.execute(context.propsValue.nodeConfig)
      }
    })
  ]
})
```

**Benefits**:
- ✅ Uses ActivePieces execution engine
- ✅ No dual engine complexity
- ✅ N8N nodes appear as pieces
- ✅ Easier to maintain

**Limitations**:
- ❌ N8N workflows still need conversion
- ❌ May lose some N8N-specific features
- ❌ Graph structure not preserved

**Complexity**: ⚠️ **Medium-High**

### Option 3: N8N Engine as Microservice

**Approach**: Run N8N engine as separate service

**Implementation**:
```
┌─────────────────────────────────────┐
│     ActivePieces Platform          │
│  ┌──────────────────────────────┐  │
│  │  ActivePieces Engine         │  │
│  └──────────────────────────────┘  │
│              │                      │
│              │ HTTP/gRPC            │
│              ▼                      │
│  ┌──────────────────────────────┐  │
│  │  N8N Engine Service          │  │
│  │  (Separate Process/Container)│  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

**Benefits**:
- ✅ Isolation of engines
- ✅ Independent scaling
- ✅ Easier to maintain separately
- ✅ Can use N8N API directly

**Limitations**:
- ❌ Network overhead
- ❌ State synchronization complexity
- ❌ Additional infrastructure

**Complexity**: ⚠️ **Medium**

## Implementation Challenges

### 1. Data Format Conversion
- **ActivePieces**: Tree structure with `nextAction`
- **N8N**: Graph with connections
- **Challenge**: Need bidirectional conversion

### 2. State Management
- **ActivePieces**: Single execution context
- **N8N**: Node-level state
- **Challenge**: Different state models

### 3. Error Handling
- **ActivePieces**: Flow-level error handling
- **N8N**: Node-level error handling
- **Challenge**: Unified error reporting

### 4. UI/UX
- **ActivePieces**: Step-based builder
- **N8N**: Node-based canvas
- **Challenge**: Two different interfaces

### 5. Credentials/Connections
- **ActivePieces**: Connections stored separately
- **N8N**: Credentials in node settings
- **Challenge**: Mapping between systems

## Alternative Approaches

### 1. Template Conversion (Recommended)
- Convert N8N templates to ActivePieces format
- Single execution engine
- Simpler maintenance
- **See**: `N8N_IMPORT_RESEARCH.md`

### 2. N8N Integration Piece
- Create ActivePieces piece that calls N8N API
- Execute N8N workflows remotely
- No engine embedding needed

### 3. Shared Node Library
- Extract common integrations
- Create compatible pieces for both
- Share piece definitions

## Cost-Benefit Analysis

### Benefits of Embedding
1. ✅ Native N8N workflow execution
2. ✅ Access to N8N's node library
3. ✅ No conversion needed
4. ✅ Supports complex N8N workflows

### Costs of Embedding
1. ❌ License fees/restrictions (SUL)
2. ❌ Dual engine maintenance
3. ❌ Complex architecture
4. ❌ User confusion (two paradigms)
5. ❌ Increased codebase size
6. ❌ Testing complexity (two engines)

### ROI Assessment
**Not Recommended** for MVP or initial implementation:
- High complexity
- Legal/licensing risks
- Maintenance burden
- User experience concerns

**May Consider** for future:
- If template conversion insufficient
- If user demand is high
- If licensing can be resolved
- If resources allow

## Recommended Approach

### Phase 1: Template Conversion (Current)
- Implement N8N template converter
- Convert to ActivePieces format
- Single execution engine
- **Timeline**: 2-3 months

### Phase 2: N8N Integration Piece (If Needed)
- Create piece that calls N8N API
- Execute N8N workflows remotely
- No embedding required
- **Timeline**: 1-2 weeks

### Phase 3: Evaluate Embedding (Future)
- Assess user demand
- Resolve licensing
- Consider architecture if needed
- **Timeline**: 6+ months

## Conclusion

**Embedding N8N's engine is technically possible but NOT recommended** for the following reasons:

1. **Legal Risk**: N8N's SUL has commercial restrictions
2. **Complexity**: Dual engine architecture is complex
3. **Maintenance**: Ongoing burden of maintaining two engines
4. **User Experience**: Confusion between two paradigms
5. **ROI**: Template conversion provides better ROI

**Better Alternatives**:
1. **Template Conversion** (recommended)
2. **N8N API Integration** (if needed)
3. **Shared Node Library** (long-term)

## Next Steps

1. ✅ **Continue with template conversion** (see `N8N_IMPORT_RESEARCH.md`)
2. ⚠️ **Legal review** if considering embedding
3. 📊 **Monitor user demand** for native N8N execution
4. 🔄 **Revisit** if template conversion proves insufficient

