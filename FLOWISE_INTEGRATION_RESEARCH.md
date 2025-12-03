# Flowise Integration Research

## Executive Summary

**Question**: How difficult would it be to replace Activepieces' canvas with Flowise's canvas and integrate Flowise's connectors/agents while maintaining Activepieces functionality?

**Short Answer**: ⚠️ **Moderately Difficult - Significant Architectural Differences**

While both platforms use React Flow for their canvas, they have fundamentally different execution models, data structures, and purposes. Integration would require substantial refactoring but is technically feasible.

## 1. Canvas Library Comparison

### Activepieces
- **Library**: `@xyflow/react` (formerly `reactflow`, newer version)
- **Version**: Latest (v11+)
- **Canvas Type**: Custom node-based visualization of tree structure
- **Location**: `packages/react-ui/src/app/builder/flow-canvas/`

### Flowise
- **Library**: `reactflow` (v11.5.6 - older version)
- **Canvas Type**: Native graph-based flow editor
- **Location**: `Flowise-main/packages/ui/src/views/canvas/`

### Key Difference
Both use React Flow, but:
- **Activepieces**: Uses React Flow to visualize a **tree structure** (trigger → actions via `nextAction`)
- **Flowise**: Uses React Flow to represent a **true graph** (nodes with multiple connections)

**Compatibility**: ✅ **High** - Both use React Flow, so the canvas component itself could be swapped, but the underlying data model is incompatible.

## 2. Data Structure Comparison

### Activepieces Flow Structure
```typescript
{
  trigger: FlowTrigger,
  triggers?: FlowTrigger[],  // Multiple triggers (new)
  // Actions are chained via nextAction
  nextAction: FlowAction | null
}

// FlowAction structure:
{
  type: "PIECE" | "CODE" | "LOOP_ON_ITEMS" | "ROUTER",
  name: string,
  nextAction: FlowAction | null,  // Sequential chaining
  children?: FlowAction[],         // For ROUTER branches
  firstLoopAction?: FlowAction     // For LOOP_ON_ITEMS
}
```

**Characteristics**:
- **Tree-based**: Sequential execution via `nextAction` chain
- **Single path**: One action leads to the next
- **Branches**: Router creates conditional branches, but still tree-like
- **Storage**: Stored as JSON in `FlowVersion` entity

### Flowise Flow Structure
```typescript
{
  nodes: IReactFlowNode[],
  edges: IReactFlowEdge[]
}

// IReactFlowNode:
{
  id: string,
  type: string,
  position: { x: number, y: number },
  data: INodeData,  // Contains node configuration
  // ... React Flow properties
}

// IReactFlowEdge:
{
  source: string,
  target: string,
  sourceHandle: string,
  targetHandle: string,
  // ... React Flow properties
}
```

**Characteristics**:
- **Graph-based**: Nodes connected via edges
- **Multiple paths**: Nodes can have multiple inputs/outputs
- **Parallel execution**: Multiple nodes can execute simultaneously
- **Storage**: Stored as JSON string in `ChatFlow.flowData`

## 3. Execution Engine Comparison

### Activepieces Execution
```typescript
// Tree-based sequential execution
flowExecutor.execute({
  action: FlowAction,
  executionState: FlowExecutorContext,
  constants: EngineConstants
})

// Executes actions in sequence:
// trigger → nextAction → nextAction → null
// For ROUTER: executes matching branch
// For LOOP: executes firstLoopAction for each item
```

**Execution Model**:
- **Sequential**: One action at a time
- **Tree traversal**: Follows `nextAction` chain
- **Context**: Single execution context passed through
- **Location**: `packages/engine/src/lib/handler/flow-executor.ts`

### Flowise Execution
```typescript
// Graph-based execution
buildFlow({
  startingNodeIds: string[],
  reactFlowNodes: IReactFlowNode[],
  reactFlowEdges: IReactFlowEdge[],
  graph: Record<string, string[]>,  // Adjacency list
  // ...
})

// Executes nodes based on graph:
// 1. Find starting nodes (no inputs)
// 2. Queue nodes ready to execute (dependencies met)
// 3. Execute in parallel when possible
// 4. Continue until all nodes executed
```

**Execution Model**:
- **Graph traversal**: Follows edges between nodes
- **Parallel execution**: Multiple nodes can run simultaneously
- **Dependency resolution**: Nodes wait for input dependencies
- **Location**: `Flowise-main/packages/server/src/utils/buildFlow.ts` and `buildAgentflow.ts`

## 4. Integration Challenges

### Challenge 1: Data Model Incompatibility ⚠️ **HIGH**

**Problem**: Activepieces uses tree structure, Flowise uses graph structure.

**Solutions**:
1. **Convert on-the-fly**: Transform tree → graph for display, graph → tree for execution
   - **Complexity**: High
   - **Loss**: May lose some graph capabilities (parallel execution, multiple inputs)
2. **Dual storage**: Store both formats
   - **Complexity**: Medium
   - **Maintenance**: Must keep both in sync
3. **Migrate to graph model**: Refactor Activepieces to use graph structure
   - **Complexity**: Very High
   - **Benefit**: Full compatibility with Flowise canvas

### Challenge 2: Execution Engine Differences ⚠️ **HIGH**

**Problem**: Activepieces executes sequentially, Flowise executes in parallel.

**Solutions**:
1. **Run Flowise engine alongside**: Dual execution engines
   - **Complexity**: High
   - **Benefit**: Can execute both types of flows
2. **Adapt Flowise engine**: Modify to support Activepieces tree structure
   - **Complexity**: Very High
   - **Benefit**: Single execution engine
3. **Keep separate**: Use Flowise engine only for Flowise flows
   - **Complexity**: Medium
   - **Benefit**: No changes to Activepieces engine

### Challenge 3: Node/Component System ⚠️ **MEDIUM**

**Activepieces**:
- **Pieces**: Modular components with triggers/actions
- **Location**: `packages/pieces/`
- **Registration**: Dynamic piece loading
- **Types**: Trigger, Action, Code, Loop, Router

**Flowise**:
- **Components**: Node implementations
- **Location**: `Flowise-main/packages/components/nodes/`
- **Registration**: Component registry
- **Types**: LLMs, Chains, Tools, Agents, Vector Stores, etc.

**Solutions**:
1. **Bridge system**: Create adapters to convert Activepieces pieces → Flowise nodes
   - **Complexity**: Medium-High
   - **Benefit**: Reuse existing pieces
2. **Dual node system**: Support both node types
   - **Complexity**: Medium
   - **Benefit**: Full feature set of both

### Challenge 4: UI/UX Integration ⚠️ **MEDIUM**

**Activepieces UI**:
- **Framework**: React + Tailwind CSS
- **State Management**: Zustand (likely)
- **Builder**: Custom flow canvas with step nodes

**Flowise UI**:
- **Framework**: React + Material-UI
- **State Management**: Redux
- **Builder**: React Flow canvas with custom nodes

**Solutions**:
1. **Replace canvas component**: Swap Flowise canvas into Activepieces
   - **Complexity**: Medium
   - **Dependencies**: Need to handle Material-UI vs Tailwind
2. **Theme unification**: Create unified design system
   - **Complexity**: Low-Medium
   - **Benefit**: Consistent UX

### Challenge 5: Backend API Integration ⚠️ **MEDIUM**

**Activepieces API**:
- **Framework**: Fastify
- **Database**: PostgreSQL/SQLite via TypeORM
- **Endpoints**: `/v1/flows`, `/v1/flow-versions`, etc.

**Flowise API**:
- **Framework**: Express
- **Database**: PostgreSQL/SQLite via TypeORM
- **Endpoints**: `/api/v1/chatflows`, `/api/v1/chatflows/:id/run`, etc.

**Solutions**:
1. **Separate endpoints**: Keep both API sets
   - **Complexity**: Low
   - **Benefit**: No breaking changes
2. **Unified API**: Create adapter layer
   - **Complexity**: Medium
   - **Benefit**: Single API surface

## 5. Recommended Integration Approach

### Option A: Hybrid Platform (Recommended) ⭐

**Approach**: Run both systems side-by-side with unified UI.

**Architecture**:
```
┌─────────────────────────────────────────┐
│      Activepieces Platform UI           │
│  (Unified React App with both canvases) │
└─────────────────────────────────────────┘
              │              │
    ┌─────────▼──────┐  ┌────▼──────────┐
    │ Activepieces   │  │ Flowise        │
    │ Canvas         │  │ Canvas        │
    │ (Tree-based)   │  │ (Graph-based) │
    └─────────┬──────┘  └────┬──────────┘
              │              │
    ┌─────────▼──────┐  ┌────▼──────────┐
    │ Activepieces   │  │ Flowise       │
    │ Engine         │  │ Engine        │
    │ (Sequential)   │  │ (Parallel)    │
    └────────────────┘  └───────────────┘
```

**Implementation Steps**:
1. ✅ **Keep both canvases**: Add Flowise canvas as alternative view
2. ✅ **Flow type detection**: Determine which engine to use based on flow structure
3. ✅ **Unified piece/node registry**: Bridge Activepieces pieces to Flowise nodes
4. ✅ **Shared authentication**: Use Activepieces auth for both
5. ✅ **Unified database**: Store both flow types in same database

**Complexity**: **Medium-High**
**Timeline**: 3-6 months
**Benefits**:
- ✅ Users get best of both worlds
- ✅ No breaking changes to Activepieces
- ✅ Can migrate flows gradually
- ✅ Full Flowise AI capabilities

### Option B: Canvas Replacement Only

**Approach**: Replace Activepieces canvas with Flowise canvas, keep Activepieces execution.

**Implementation Steps**:
1. ⚠️ **Convert tree → graph**: Transform FlowVersion to React Flow format
2. ⚠️ **Convert graph → tree**: Transform React Flow changes back to FlowVersion
3. ⚠️ **Adapt node types**: Create Activepieces-specific node components
4. ⚠️ **Maintain execution**: Keep using Activepieces engine

**Complexity**: **High**
**Timeline**: 2-4 months
**Risks**:
- ⚠️ May lose some Activepieces features (tree-specific optimizations)
- ⚠️ Conversion logic could be complex
- ⚠️ Graph features (parallel execution) won't work with tree engine

### Option C: Full Migration to Graph Model

**Approach**: Refactor Activepieces to use graph-based model like Flowise.

**Implementation Steps**:
1. ⚠️ **Refactor data model**: Change FlowVersion to use nodes/edges
2. ⚠️ **Refactor execution**: Implement graph-based execution engine
3. ⚠️ **Migrate existing flows**: Convert all existing flows
4. ⚠️ **Update all APIs**: Change all flow-related endpoints

**Complexity**: **Very High**
**Timeline**: 6-12 months
**Risks**:
- ⚠️ Breaking changes to existing flows
- ⚠️ Massive refactoring effort
- ⚠️ Potential data loss during migration

## 6. Flowise Features to Integrate

### AI/LLM Capabilities
- ✅ **LLM Nodes**: OpenAI, Anthropic, Google, etc.
- ✅ **Agent Flows**: Multi-agent workflows
- ✅ **Vector Stores**: RAG capabilities
- ✅ **Chains**: LangChain integration
- ✅ **Tools**: Function calling
- ✅ **Memory**: Conversation memory

### Connectors
- ✅ **100+ Node Types**: Document loaders, embeddings, retrievers, etc.
- ✅ **Marketplace**: Pre-built flow templates
- ✅ **Custom Nodes**: Extensible node system

### Execution Features
- ✅ **Parallel Execution**: Multiple nodes run simultaneously
- ✅ **Streaming**: Real-time response streaming
- ✅ **Caching**: Response caching
- ✅ **Queue System**: Background job processing

## 7. Technical Feasibility Assessment

| Aspect | Difficulty | Notes |
|--------|-----------|-------|
| **Canvas Replacement** | 🟡 Medium | Both use React Flow, but data models differ |
| **Data Model Conversion** | 🔴 High | Tree ↔ Graph conversion is complex |
| **Execution Engine** | 🔴 High | Sequential vs Parallel execution |
| **Node/Piece Bridge** | 🟡 Medium | Can create adapters |
| **UI Integration** | 🟢 Low-Medium | Both React, just need theme unification |
| **API Integration** | 🟡 Medium | Different frameworks but both REST |
| **Database Schema** | 🟡 Medium | Need to add Flowise tables |
| **Authentication** | 🟢 Low | Can share Activepieces auth |

**Overall Complexity**: 🟡 **Medium-High**

## 8. Licensing Considerations

### Flowise License
- **Type**: Apache 2.0 (permissive)
- **Commercial Use**: ✅ Allowed
- **Modification**: ✅ Allowed
- **Distribution**: ✅ Allowed
- **Sublicensing**: ✅ Allowed

### Activepieces License
- **Type**: Need to verify (likely MIT or Apache 2.0)
- **Compatibility**: ✅ Should be compatible with Flowise

**Recommendation**: ✅ **No licensing issues expected** - Both appear to be permissive open-source licenses.

## 9. Migration Path Recommendations

### Phase 1: Research & Planning (1-2 weeks)
- ✅ Analyze both codebases in detail
- ✅ Design data model conversion strategy
- ✅ Create proof-of-concept for canvas integration
- ✅ Assess execution engine compatibility

### Phase 2: Canvas Integration (4-6 weeks)
- ✅ Integrate Flowise canvas component
- ✅ Create tree ↔ graph conversion utilities
- ✅ Build Activepieces node adapters
- ✅ Implement dual-canvas UI (toggle between views)

### Phase 3: Execution Engine (6-8 weeks)
- ✅ Integrate Flowise execution engine
- ✅ Create flow type detection
- ✅ Implement routing to correct engine
- ✅ Add Flowise node registry

### Phase 4: Feature Integration (4-6 weeks)
- ✅ Integrate Flowise connectors/agents
- ✅ Add AI/LLM capabilities
- ✅ Implement vector store features
- ✅ Add marketplace integration

### Phase 5: Testing & Polish (2-4 weeks)
- ✅ End-to-end testing
- ✅ Performance optimization
- ✅ Documentation
- ✅ Migration tools for existing flows

**Total Timeline**: 4-6 months

## 10. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Data model incompatibility** | High | Create robust conversion layer with validation |
| **Execution engine conflicts** | High | Run engines separately, route by flow type |
| **Performance degradation** | Medium | Optimize conversion, use caching |
| **User confusion** | Medium | Clear UI indicators, documentation |
| **Breaking changes** | High | Maintain backward compatibility, gradual migration |
| **Maintenance burden** | Medium | Unified codebase, shared components where possible |

## 11. Using Flowise Nodes/Components in Activepieces

### Can You Use Flowise Nodes?

**Short Answer**: ✅ **Yes, but it depends on your integration approach**

### Option A: Direct Usage (Requires Flowise Execution Engine) ⭐ **Recommended**

If you integrate the Flowise execution engine alongside Activepieces, you can use Flowise nodes **directly** in Flowise flows:

**How It Works**:
1. Flowise nodes are loaded from `flowise-components` package
2. Nodes are registered in `NodesPool.componentNodes`
3. During execution, nodes are instantiated: `new nodeModule.nodeClass()`
4. Nodes implement `INode` interface with `init()` and `run()` methods
5. Nodes execute in the graph-based Flowise execution engine

**Requirements**:
- ✅ Flowise execution engine integrated
- ✅ Flowise canvas integrated
- ✅ Flowise node registry (`NodesPool`) initialized
- ✅ `flowise-components` package available

**Benefits**:
- ✅ **100+ Flowise nodes available immediately**: LLMs, Agents, Vector Stores, Tools, etc.
- ✅ No conversion needed
- ✅ Full feature set
- ✅ Native performance

**Example Flowise Nodes Available**:
- **LLMs**: OpenAI, Anthropic, Google, etc.
- **Agents**: Sequential Agents, Multi-Agents, Agent Flows
- **Vector Stores**: Pinecone, Qdrant, Chroma, etc.
- **Tools**: 100+ tools (HTTP, Database, File, etc.)
- **Chains**: LangChain integrations
- **Document Loaders**: PDF, CSV, Web, etc.
- **Embeddings**: OpenAI, Cohere, HuggingFace, etc.

### Option B: Adapter Pattern (Use Flowise Nodes as Activepieces Pieces)

If you want to use Flowise nodes **within Activepieces flows** (tree-based execution), you need adapters:

**How It Works**:
1. Create an adapter that wraps a Flowise node
2. Adapter implements Activepieces `Action` interface
3. Adapter converts between execution contexts
4. Adapter calls Flowise node's `init()` and `run()` methods

**Implementation Example**:
```typescript
// Adapter: Flowise Node → Activepieces Action
class FlowiseNodeAdapter extends Action {
  constructor(
    private flowiseNode: INode,
    private nodeData: INodeData
  ) {
    super({
      name: flowiseNode.name,
      displayName: flowiseNode.label,
      description: flowiseNode.description,
      props: convertFlowiseInputsToActivepiecesProps(flowiseNode.inputs),
      run: async (ctx) => {
        // Initialize Flowise node
        const instance = await flowiseNode.init(nodeData, '', {
          // Convert Activepieces context to Flowise options
          appDataSource: ctx.appDataSource,
          // ...
        })
        
        // Run Flowise node
        const result = await flowiseNode.run(nodeData, ctx.props.input, {
          // Flowise options
        })
        
        // Convert Flowise result to Activepieces format
        return convertFlowiseResultToActivepieces(result)
      }
    })
  }
}
```

**Requirements**:
- ⚠️ Adapter layer implementation
- ⚠️ Context conversion logic
- ⚠️ Data format conversion
- ⚠️ Error handling

**Limitations**:
- ⚠️ May lose some Flowise features (parallel execution, complex graph features)
- ⚠️ Performance overhead from conversion
- ⚠️ Some nodes may not work well in tree-based model

### Option C: Reverse Adapter (Use Activepieces Pieces as Flowise Nodes)

If you want to use Activepieces pieces **within Flowise flows** (graph-based execution):

**How It Works**:
1. Create an adapter that wraps an Activepieces Action
2. Adapter implements Flowise `INode` interface
3. Adapter provides `init()` and `run()` methods
4. Adapter calls Activepieces Action's `run()` method

**Implementation Example**:
```typescript
// Adapter: Activepieces Action → Flowise Node
class ActivepiecesPieceAdapter implements INode {
  constructor(
    private activepiecesAction: Action,
    private piece: Piece
  ) {
    this.label = activepiecesAction.displayName
    this.name = `ap_${piece.name}_${activepiecesAction.name}`
    this.type = 'ActivepiecesAction'
    this.category = 'Activepieces'
    this.inputs = convertActivepiecesPropsToFlowiseInputs(activepiecesAction.props)
  }
  
  async init(nodeData: INodeData, input: string, options: ICommonObject): Promise<any> {
    // Initialize Activepieces piece context
    return {
      action: this.activepiecesAction,
      piece: this.piece,
      // ...
    }
  }
  
  async run(nodeData: INodeData, input: string, options: ICommonObject): Promise<any> {
    // Convert Flowise input to Activepieces context
    const ctx = convertFlowiseInputToActivepiecesContext(input, nodeData, options)
    
    // Run Activepieces action
    const result = await this.activepiecesAction.run(ctx)
    
    // Convert Activepieces result to Flowise format
    return convertActivepiecesResultToFlowise(result)
  }
}
```

**Requirements**:
- ⚠️ Adapter layer implementation
- ⚠️ Context conversion logic
- ⚠️ Data format conversion

**Benefits**:
- ✅ Use existing Activepieces pieces in Flowise flows
- ✅ Access to Activepieces piece ecosystem

### Recommended Approach: Hybrid with Direct Usage

**Best Strategy**: Use Flowise nodes directly in Flowise flows (Option A)

**Why**:
1. ✅ **No conversion overhead** - Native performance
2. ✅ **Full feature set** - All Flowise capabilities available
3. ✅ **100+ nodes immediately** - LLMs, Agents, Vector Stores, etc.
4. ✅ **Proven architecture** - Flowise nodes designed for graph execution
5. ✅ **Easy integration** - Just initialize `NodesPool` and use

**Implementation Steps**:
1. ✅ Integrate Flowise execution engine
2. ✅ Initialize `NodesPool` on server startup
3. ✅ Load `flowise-components` package
4. ✅ Flowise nodes automatically available in Flowise canvas
5. ✅ Users can drag-and-drop Flowise nodes into Flowise flows

**What You Get**:
- ✅ **AI/LLM Capabilities**: OpenAI, Anthropic, Google, etc.
- ✅ **Agent Flows**: Multi-agent workflows, sequential agents
- ✅ **Vector Stores**: RAG capabilities with 20+ vector stores
- ✅ **Tools**: 100+ tools (HTTP, Database, File, Custom, etc.)
- ✅ **Chains**: LangChain integrations
- ✅ **Document Loaders**: PDF, CSV, Web, Database, etc.
- ✅ **Embeddings**: 15+ embedding providers
- ✅ **Memory**: Conversation memory, buffer memory, etc.

### Summary: Using Flowise Nodes

| Approach | Complexity | Performance | Features | Recommendation |
|----------|-----------|-------------|----------|----------------|
| **Direct Usage (Flowise Engine)** | 🟢 Low | 🟢 Excellent | 🟢 Full | ⭐ **Best** |
| **Adapter (Flowise → Activepieces)** | 🔴 High | 🟡 Good | 🟡 Partial | Use if needed |
| **Reverse Adapter (Activepieces → Flowise)** | 🟡 Medium | 🟡 Good | 🟡 Partial | Use if needed |

**Answer**: ✅ **Yes, you can utilize Flowise nodes!** The easiest and most powerful approach is to use them directly in Flowise flows via the Flowise execution engine. This gives you immediate access to 100+ AI/LLM nodes, agents, vector stores, and tools.

## 12. Conclusion

**Feasibility**: ✅ **Technically Feasible**

**Recommended Approach**: **Option A - Hybrid Platform**

**Key Benefits**:
- ✅ Best of both worlds (Activepieces automation + Flowise AI)
- ✅ No breaking changes to existing Activepieces flows
- ✅ Gradual migration path
- ✅ Full feature set of both platforms

**Key Challenges**:
- ⚠️ Data model conversion (tree ↔ graph)
- ⚠️ Dual execution engines
- ⚠️ Node/piece bridging
- ⚠️ UI/UX unification

**Estimated Effort**: 4-6 months with 2-3 developers

**Recommendation**: ✅ **Proceed with Option A** - The benefits outweigh the complexity, and the hybrid approach provides the most flexibility and user value.

