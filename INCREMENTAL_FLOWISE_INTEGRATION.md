# Incremental Flowise Integration Strategy

## Executive Summary

**Approach**: Add Flowise canvas and execution engine as a **standalone parallel system** initially, then gradually integrate and eventually swap the canvas.

**Key Insight**: Run both systems side-by-side, migrate incrementally, swap when ready.

**Timeline**: 4-6 months (faster than full integration)
**Risk**: Low (incremental, non-breaking)
**Complexity**: Medium (parallel systems initially)

---

## 1. Strategy Overview

### Phase 1: Parallel Systems (Months 1-2)
- Add Flowise canvas as separate route/page
- Add Flowise execution engine alongside Activepieces engine
- Both systems run independently
- Users can choose which to use

### Phase 2: Integration (Months 3-4)
- Integrate Flowise nodes into unified palette
- Unified execution engine (route to appropriate engine)
- Data model conversion utilities
- Cross-system compatibility

### Phase 3: Migration (Months 5-6)
- Migrate Activepieces flows to Flowise format
- Swap canvas (make Flowise default)
- Deprecate old canvas gradually
- Full unification

---

## 2. Detailed Implementation Plan

### Phase 1: Standalone Flowise System (Months 1-2)

#### Step 1: Add Flowise Canvas as Separate Route

**New Route**: `/flows/flowise/:id` or `/flows/graph/:id`

**Implementation**:
```typescript
// New route in router
<Route path="/flows/graph/:id" element={<FlowiseFlowBuilder />} />

// FlowiseFlowBuilder component
const FlowiseFlowBuilder = () => {
  // Use Flowise canvas component directly
  return (
    <FlowiseCanvas
      flowId={flowId}
      onSave={handleSave}
      onExecute={handleExecute}
    />
  )
}
```

**Benefits**:
- ✅ No disruption to existing flows
- ✅ Can test Flowise canvas independently
- ✅ Users can try new canvas without risk
- ✅ Easy to rollback if issues

**Timeline**: 2-3 weeks

#### Step 2: Add Flowise Execution Engine

**New Service**: `FlowiseExecutionService`

**Implementation**:
```typescript
// packages/server/api/src/app/flowise/flowise-execution-service.ts
export class FlowiseExecutionService {
  private nodesPool: NodesPool
  private executionEngine: FlowiseExecutionEngine
  
  async initialize() {
    // Initialize Flowise components
    this.nodesPool = new NodesPool()
    await this.nodesPool.initialize()
    this.executionEngine = new FlowiseExecutionEngine()
  }
  
  async executeFlow(flow: FlowiseFlow, input: any) {
    // Execute using Flowise engine
    return await this.executionEngine.execute({
      reactFlowNodes: flow.nodes,
      reactFlowEdges: flow.edges,
      // ... Flowise execution params
    })
  }
}
```

**API Endpoint**: `/v1/flowise/flows/:id/execute`

**Benefits**:
- ✅ Flowise engine runs independently
- ✅ No conflicts with Activepieces engine
- ✅ Can test execution separately
- ✅ Easy to debug

**Timeline**: 2-3 weeks

#### Step 3: Flowise Flow Storage

**New Entity**: `FlowiseFlow` (or extend existing `Flow`)

**Database Schema**:
```typescript
@Entity()
class FlowiseFlow {
  id: string
  name: string
  projectId: string
  flowData: string  // JSON string of nodes/edges
  type: 'flowise' | 'activepieces' | 'unified'
  createdDate: Date
  updatedDate: Date
}
```

**API Endpoints**:
```typescript
// Flowise-specific endpoints
POST   /v1/flowise/flows          // Create Flowise flow
GET    /v1/flowise/flows          // List Flowise flows
GET    /v1/flowise/flows/:id      // Get Flowise flow
PATCH  /v1/flowise/flows/:id      // Update Flowise flow
DELETE /v1/flowise/flows/:id      // Delete Flowise flow
POST   /v1/flowise/flows/:id/run  // Execute Flowise flow
```

**Benefits**:
- ✅ Separate storage for Flowise flows
- ✅ Can coexist with Activepieces flows
- ✅ Easy to migrate later
- ✅ Type safety

**Timeline**: 1-2 weeks

#### Step 4: UI Integration

**Add to Sidebar**:
```typescript
// Add "Graph Flows" menu item
{
  type: 'link',
  to: '/flows/graph',
  label: 'Graph Flows',
  icon: Network,
  // Show alongside existing "Flows"
}
```

**Flow List Page**:
```typescript
// Show both flow types
<Tabs>
  <Tab label="Tree Flows" value="tree">
    <FlowList type="activepieces" />
  </Tab>
  <Tab label="Graph Flows" value="graph">
    <FlowList type="flowise" />
  </Tab>
</Tabs>
```

**Benefits**:
- ✅ Users can access both systems
- ✅ Clear separation
- ✅ Easy to understand
- ✅ Can migrate gradually

**Timeline**: 1 week

**Phase 1 Total**: 6-9 weeks (1.5-2 months)

---

### Phase 2: Integration & Unification (Months 3-4)

#### Step 1: Unified Node Palette

**Combine Nodes in Single Palette**:
```typescript
class UnifiedNodePalette {
  private flowiseNodes: Map<string, FlowiseNode>
  private activepiecesPieces: Map<string, ActivepiecesPiece>
  
  getAllNodes(): UnifiedNode[] {
    return [
      ...this.flowiseNodes.values(),
      ...this.activepiecesPieces.values()
    ]
  }
  
  getNodeById(id: string): UnifiedNode {
    return this.flowiseNodes.get(id) || 
           this.activepiecesPieces.get(id)
  }
}
```

**UI**:
```typescript
// Single palette showing all nodes
<NodePalette>
  <NodeCategory name="AI/LLM" source="flowise">
    {/* Flowise nodes */}
  </NodeCategory>
  <NodeCategory name="Automation" source="activepieces">
    {/* Activepieces pieces */}
  </NodeCategory>
</NodePalette>
```

**Timeline**: 2-3 weeks

#### Step 2: Unified Execution Engine

**Router to Appropriate Engine**:
```typescript
class UnifiedExecutionEngine {
  async execute(flow: UnifiedFlow) {
    // Detect flow type
    if (flow.type === 'flowise' || this.isGraphFlow(flow)) {
      return await this.flowiseEngine.execute(flow)
    } else {
      return await this.activepiecesEngine.execute(flow)
    }
  }
  
  private isGraphFlow(flow: UnifiedFlow): boolean {
    // Check if flow has graph structure (nodes/edges)
    return flow.nodes && flow.edges
  }
}
```

**Benefits**:
- ✅ Single execution API
- ✅ Automatic routing
- ✅ Supports both formats
- ✅ Can migrate gradually

**Timeline**: 2-3 weeks

#### Step 3: Data Model Conversion

**Tree → Graph Converter**:
```typescript
class FlowConverter {
  // Convert Activepieces tree → Flowise graph
  static toFlowise(apFlow: FlowVersion): FlowiseFlow {
    const graph = this.treeToGraph(apFlow.trigger, apFlow.nextAction)
    return {
      nodes: graph.nodes,
      edges: graph.edges,
      type: 'flowise'
    }
  }
  
  // Convert Flowise graph → Activepieces tree
  static toActivepieces(flowiseFlow: FlowiseFlow): FlowVersion {
    const tree = this.graphToTree(flowiseFlow.nodes, flowiseFlow.edges)
    return {
      trigger: tree.trigger,
      nextAction: tree.nextAction,
      // ...
    }
  }
}
```

**Benefits**:
- ✅ Can convert between formats
- ✅ Migration path
- ✅ Backward compatibility
- ✅ Gradual transition

**Timeline**: 2-3 weeks

#### Step 4: Cross-System Compatibility

**Activepieces Pieces in Flowise Canvas**:
```typescript
// Adapter to use Activepieces pieces in Flowise
class ActivepiecesPieceAdapter implements INode {
  constructor(private piece: Piece, private action: Action) {
    // Adapt Activepieces piece to Flowise node interface
  }
  
  async run(nodeData: INodeData, input: string, options: ICommonObject) {
    // Execute via Activepieces engine
    const context = convertToActivepiecesContext(input, nodeData, options)
    return await this.action.run(context)
  }
}
```

**Flowise Nodes in Activepieces Canvas** (if needed):
```typescript
// Adapter to use Flowise nodes in Activepieces
class FlowiseNodeAdapter extends Action {
  constructor(private flowiseNode: INode) {
    // Adapt Flowise node to Activepieces action interface
  }
  
  async run(context: ActionContext) {
    // Execute via Flowise engine
    const result = await this.flowiseNode.run(
      convertToFlowiseNodeData(context),
      context.props.input,
      convertToFlowiseOptions(context)
    )
    return convertFromFlowiseResult(result)
  }
}
```

**Timeline**: 3-4 weeks

**Phase 2 Total**: 9-13 weeks (2-3 months)

---

### Phase 3: Canvas Swap & Migration (Months 5-6)

#### Step 1: Make Flowise Canvas Default

**Update Routes**:
```typescript
// Make Flowise canvas the default
<Route path="/flows/:id" element={<FlowiseFlowBuilder />} />

// Keep old canvas as fallback
<Route path="/flows/tree/:id" element={<ActivepiecesFlowBuilder />} />
```

**Migration Tool**:
```typescript
// Auto-convert existing flows
async function migrateFlows() {
  const activepiecesFlows = await getActivepiecesFlows()
  
  for (const flow of activepiecesFlows) {
    const flowiseFlow = FlowConverter.toFlowise(flow)
    await saveFlowiseFlow(flowiseFlow)
    // Mark original as migrated
    await markAsMigrated(flow.id)
  }
}
```

**Timeline**: 2-3 weeks

#### Step 2: Unified Flow Format

**Single Flow Entity**:
```typescript
@Entity()
class UnifiedFlow {
  id: string
  name: string
  projectId: string
  
  // Support both formats
  // Tree format (Activepieces)
  trigger?: FlowTrigger
  nextAction?: FlowAction
  
  // Graph format (Flowise)
  nodes?: IReactFlowNode[]
  edges?: IReactFlowEdge[]
  
  // Metadata
  type: 'tree' | 'graph' | 'unified'
  version: number
  createdDate: Date
  updatedDate: Date
}
```

**Benefits**:
- ✅ Single source of truth
- ✅ Supports both formats
- ✅ Can migrate gradually
- ✅ Backward compatible

**Timeline**: 2-3 weeks

#### Step 3: Deprecate Old Canvas

**Gradual Deprecation**:
```typescript
// Phase 1: Show warning
if (usingOldCanvas) {
  showWarning("Old canvas is deprecated. Please migrate to graph canvas.")
}

// Phase 2: Redirect to new canvas
if (usingOldCanvas) {
  redirectToGraphCanvas(flowId)
}

// Phase 3: Remove old canvas
// (After all flows migrated)
```

**Timeline**: 1-2 weeks

**Phase 3 Total**: 5-8 weeks (1-2 months)

---

## 3. Architecture: Parallel Systems

### Initial Architecture (Phase 1)

```
┌─────────────────────────────────────────┐
│      Activepieces Application            │
├─────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────┐│
│  │ Activepieces     │  │ Flowise       ││
│  │ Canvas           │  │ Canvas        ││
│  │ (Tree-based)     │  │ (Graph-based) ││
│  └──────────────────┘  └──────────────┘│
│         │                    │          │
│  ┌──────▼──────┐      ┌──────▼──────┐  │
│  │ Activepieces│      │ Flowise     │  │
│  │ Engine      │      │ Engine      │  │
│  └──────┬──────┘      └──────┬──────┘  │
│         │                    │          │
│  ┌──────▼────────────────────▼──────┐  │
│  │     Shared Infrastructure        │  │
│  │  - Multi-tenancy                 │  │
│  │  - Authentication                │  │
│  │  - Database                      │  │
│  │  - Collections/Pages             │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Final Architecture (Phase 3)

```
┌─────────────────────────────────────────┐
│      Unified Platform                   │
├─────────────────────────────────────────┤
│  ┌──────────────────────────────────┐  │
│  │     Flowise Canvas (Default)       │  │
│  │  - Graph-based editor              │  │
│  │  - Unified node palette            │  │
│  │  - Supports all node types         │  │
│  └──────────────────────────────────┘  │
│              │                           │
│  ┌──────────▼──────────┐                │
│  │ Unified Execution   │                │
│  │ Engine              │                │
│  │  - Routes to engine │                │
│  │  - Supports both    │                │
│  └──────────┬──────────┘                │
│         │   │   │                        │
│    ┌────┘   │   └────┐                  │
│    │        │        │                  │
│ ┌──▼──┐ ┌──▼──┐ ┌───▼──┐              │
│ │Flow│ │Active│ │ N8N  │              │
│ │Node│ │Piece │ │Node  │              │
│ └────┘ └──────┘ └──────┘              │
└─────────────────────────────────────────┘
```

---

## 4. Benefits of This Approach

### ✅ Faster Integration
- **Parallel Development**: Can work on Flowise while Activepieces continues
- **Incremental**: Add features one at a time
- **No Breaking Changes**: Existing flows keep working
- **Timeline**: 4-6 months vs 6-9 months

### ✅ Lower Risk
- **Non-Breaking**: Don't touch existing flows initially
- **Testable**: Can test Flowise independently
- **Rollback**: Easy to revert if issues
- **Gradual**: Migrate when ready

### ✅ Better User Experience
- **Choice**: Users can try new canvas
- **Migration Path**: Clear path to migrate flows
- **No Disruption**: Existing users unaffected
- **Gradual Adoption**: Users migrate at their pace

### ✅ Technical Benefits
- **Isolation**: Flowise runs independently initially
- **Debugging**: Easier to debug separate systems
- **Testing**: Can test each system separately
- **Integration**: Gradual integration reduces complexity

---

## 5. Implementation Details

### Step 1: Add Flowise Package

**Install Flowise Components**:
```bash
# Add flowise-components as dependency
npm install flowise-components

# Or copy Flowise code into your monorepo
# packages/flowise/
#   ├── canvas/     (UI components)
#   ├── engine/     (Execution engine)
#   └── nodes/      (Node registry)
```

**Project Structure**:
```
packages/
├── react-ui/              (existing)
├── server/
│   ├── api/              (existing)
│   └── flowise/          (NEW - Flowise integration)
│       ├── flowise-execution-service.ts
│       ├── flowise-flow-entity.ts
│       └── flowise-plugin.ts
├── flowise/              (NEW - Flowise components)
│   ├── canvas/
│   ├── engine/
│   └── nodes/
└── ...
```

### Step 2: Flowise Plugin

**Create Flowise Plugin**:
```typescript
// packages/server/api/src/app/flowise/flowise-plugin.ts
export class FlowisePlugin extends ActivepiecesPlugin {
  metadata = {
    name: 'flowise',
    version: '1.0.0'
  }
  
  async load() {
    // Initialize Flowise
    const nodesPool = new NodesPool()
    await nodesPool.initialize()
    
    // Register API endpoints
    this.app.post('/v1/flowise/flows', this.createFlow)
    this.app.get('/v1/flowise/flows', this.listFlows)
    this.app.post('/v1/flowise/flows/:id/run', this.executeFlow)
    
    // Register execution service
    this.app.decorate('flowiseExecution', new FlowiseExecutionService(nodesPool))
  }
}
```

### Step 3: Frontend Integration

**New Flowise Canvas Route**:
```typescript
// packages/react-ui/src/app/routes/flows/graph/[id]/index.tsx
export const FlowiseFlowBuilder = () => {
  const { id } = useParams()
  const { flow } = useFlowiseFlow(id)
  
  return (
    <FlowiseCanvas
      flow={flow}
      onSave={handleSave}
      onExecute={handleExecute}
    />
  )
}
```

**Add to Router**:
```typescript
// packages/react-ui/src/app/router/index.tsx
<Route path="/flows/graph/:id" element={<FlowiseFlowBuilder />} />
```

### Step 4: Sidebar Integration

**Add Menu Item**:
```typescript
// packages/react-ui/src/app/components/sidebar/dashboard/index.tsx
const graphFlowsLink: SidebarItemType = {
  type: 'link',
  to: '/flows/graph',
  label: 'Graph Flows',
  icon: Network,
  show: true
}

// Add to menu items
allItems.push(graphFlowsLink)
```

---

## 6. Migration Strategy

### Option A: Big Bang Migration (Not Recommended)
- Convert all flows at once
- Swap canvas immediately
- **Risk**: High (all users affected)

### Option B: Gradual Migration (Recommended) ⭐

**Phase 1**: New flows use Flowise
- Default new flows to Flowise canvas
- Existing flows stay on old canvas
- Users can choose

**Phase 2**: Migrate existing flows
- Auto-convert on first edit
- Or manual migration tool
- Users migrate at their pace

**Phase 3**: Deprecate old canvas
- Show warnings
- Redirect to new canvas
- Eventually remove

**Benefits**:
- ✅ Lower risk
- ✅ User choice
- ✅ Gradual adoption
- ✅ Easy rollback

---

## 7. Timeline Comparison

### Full Integration Approach
- **Timeline**: 6-9 months
- **Risk**: Medium (integration complexity)
- **Breaking**: Potentially (if not careful)

### Incremental Approach (This Strategy)
- **Timeline**: 4-6 months
- **Risk**: Low (parallel systems)
- **Breaking**: None (non-breaking)

**Faster by**: 2-3 months

---

## 8. Advantages Over Full Integration

| Aspect | Full Integration | Incremental Approach |
|--------|-----------------|---------------------|
| **Timeline** | 6-9 months | 4-6 months |
| **Risk** | Medium | Low |
| **Breaking Changes** | Possible | None |
| **User Disruption** | Possible | None |
| **Testing** | Complex | Simple (isolated) |
| **Rollback** | Difficult | Easy |
| **User Adoption** | Forced | Gradual |

---

## 9. Implementation Checklist

### Phase 1: Standalone (Months 1-2)
- [ ] Add Flowise canvas as separate route
- [ ] Add Flowise execution service
- [ ] Create Flowise flow entity
- [ ] Add Flowise API endpoints
- [ ] Add Flowise menu item
- [ ] Test Flowise canvas independently
- [ ] Test Flowise execution independently

### Phase 2: Integration (Months 3-4)
- [ ] Unified node palette
- [ ] Unified execution engine
- [ ] Data model converters
- [ ] Cross-system adapters
- [ ] Test mixed flows

### Phase 3: Migration (Months 5-6)
- [ ] Make Flowise default
- [ ] Migration tool
- [ ] Unified flow format
- [ ] Deprecate old canvas
- [ ] Remove old canvas

---

## 10. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Parallel Systems Complexity** | Medium | Keep systems separate initially, integrate gradually |
| **Data Model Conflicts** | Low | Use converters, support both formats |
| **User Confusion** | Low | Clear UI labels, migration guides |
| **Execution Conflicts** | Low | Separate engines, unified router |
| **Migration Issues** | Medium | Test converters thoroughly, manual review option |

---

## 11. Conclusion

**This Approach is EXCELLENT!** ✅

**Why**:
1. ✅ **Faster**: 4-6 months vs 6-9 months
2. ✅ **Lower Risk**: Non-breaking, incremental
3. ✅ **Better UX**: Users can try new canvas
4. ✅ **Easier Testing**: Isolated systems
5. ✅ **Easy Rollback**: Can revert if needed
6. ✅ **Gradual Migration**: Users migrate at their pace

**Key Benefits**:
- ✅ No disruption to existing users
- ✅ Can test Flowise independently
- ✅ Clear migration path
- ✅ Lower risk
- ✅ Faster timeline

**Recommendation**: ⭐ **Use This Approach**

This is the **best strategy** - it's faster, lower risk, and gives you the flexibility to migrate gradually while keeping everything working.

**Next Steps**:
1. Add Flowise canvas as separate route
2. Add Flowise execution service
3. Test independently
4. Gradually integrate
5. Migrate when ready

This gives you the **fastest path to Flowise integration** while maintaining stability and user experience.

