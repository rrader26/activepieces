# N8N Template Import Research

## Overview
This document outlines the feasibility and complexity of importing N8N workflow templates into ActivePieces.

## Current State

### ActivePieces Import Capabilities
- **Existing Import System**: ActivePieces already has a flow import system (`import-flow-dialog.tsx`)
- **Format**: Uses `FlowTemplate` format with `FlowVersionTemplate` structure
- **Import Operation**: `FlowOperationType.IMPORT_FLOW` processes the import
- **Structure**: 
  - Trigger → Actions (linked via `nextAction`)
  - Supports: Code, Pieces, Loops, Routers (branches)
  - Recursive structure for nested actions

### N8N Workflow Structure
Based on research, N8N workflows use:
- **Node-based**: Workflows are represented as nodes connected by edges
- **JSON Format**: Exported as JSON with:
  - `nodes`: Array of workflow nodes (triggers, actions)
  - `connections`: Object defining connections between nodes
  - `pinData`: Input/output pin data
  - `settings`: Workflow settings
  - `meta`: Metadata (tags, instanceId, etc.)

## Key Differences

### 1. Architecture
| Aspect | N8N | ActivePieces |
|--------|-----|--------------|
| **Structure** | Node-based graph | Tree-based (trigger → actions) |
| **Connections** | Explicit connection objects | Implicit via `nextAction` property |
| **Branches** | Multiple outputs from single node | Router nodes with children array |
| **Loops** | Special node types | `LOOP_ON_ITEMS` action with `firstLoopAction` |

### 2. Trigger/Node Types
- **N8N**: Various trigger nodes (webhook, schedule, manual, etc.)
- **ActivePieces**: `FlowTrigger` with types: `EMPTY`, `PIECE`, `WEBHOOK`

### 3. Actions/Steps
- **N8N**: Individual nodes for each operation
- **ActivePieces**: Actions with `nextAction` chain + special handling for loops/routers

## Conversion Complexity Analysis

### Low Complexity (Easy to Map)
1. **Basic Linear Flows**
   - Simple trigger → action → action chains
   - Direct mapping: N8N node → ActivePieces action
   - Connection mapping: `connections[nodeId]` → `nextAction` property

2. **Piece/Integration Nodes**
   - N8N uses app names (e.g., "Google Sheets", "Slack")
   - ActivePieces uses piece names (e.g., "@activepieces/piece-google-sheets")
   - **Requirement**: Piece name mapping table

### Medium Complexity
1. **Conditional Logic (IF Nodes)**
   - N8N: IF nodes with true/false outputs
   - ActivePieces: Router nodes with branches
   - **Conversion**: Map IF node outputs to Router branches

2. **Loops**
   - N8N: Loop nodes (Split In Batches, etc.)
   - ActivePieces: `LOOP_ON_ITEMS` action
   - **Conversion**: Map loop node to LOOP_ON_ITEMS with nested actions

3. **Code/Function Nodes**
   - N8N: Code/Function nodes with JavaScript
   - ActivePieces: `CODE` action type
   - **Conversion**: Extract code and map to CODE action

### High Complexity
1. **Multiple Triggers**
   - N8N: Can have multiple trigger nodes
   - ActivePieces: Single trigger per flow
   - **Solution**: Create separate flows OR merge triggers with Router

2. **Complex Branching**
   - N8N: Nodes can have multiple outputs (more than 2)
   - ActivePieces: Router supports multiple branches but structure differs
   - **Conversion**: Map to Router with appropriate branch structure

3. **Switch Nodes**
   - N8N: Switch nodes with multiple output routes
   - ActivePieces: Router with multiple branches
   - **Conversion**: Map switch outputs to Router branches

4. **Merge/Split Operations**
   - N8N: Merge nodes combine multiple inputs
   - ActivePieces: No direct equivalent - may need restructuring
   - **Challenge**: ActivePieces tree structure doesn't support multiple inputs easily

5. **Sub-workflows**
   - N8N: Execute Workflow nodes
   - ActivePieces: No direct sub-workflow support
   - **Solution**: Import as separate flows, create references

### Very High Complexity / Not Supported
1. **Error Handling**
   - N8N: Error triggers and error handling nodes
   - ActivePieces: Different error handling model
   - **Status**: May need manual configuration

2. **Expression Language**
   - N8N: Uses `{{ }}` expressions
   - ActivePieces: Uses different expression syntax
   - **Conversion**: Expression translator needed

3. **Credentials/Connections**
   - N8N: Credentials stored with node
   - ActivePieces: Connections stored separately
   - **Solution**: Create connections, map to pieces

4. **Webhook Configuration**
   - N8N: Webhook nodes with specific settings
   - ActivePieces: Webhook triggers with different structure
   - **Conversion**: Map webhook settings appropriately

## Implementation Approach

### Phase 1: Basic Converter (MVP)
1. **Node Parser**
   - Parse N8N JSON structure
   - Extract nodes and connections
   - Build node dependency graph

2. **Simple Linear Flow Converter**
   - Convert single trigger → linear action chain
   - Map N8N nodes to ActivePieces actions
   - Handle piece name mapping

3. **Basic Piece Mapping**
   - Create mapping table: N8N app → ActivePieces piece
   - Handle common integrations (Google, Slack, etc.)

### Phase 2: Advanced Features
1. **Conditional Logic**
   - Convert IF nodes to Routers
   - Map true/false branches

2. **Loops**
   - Detect loop patterns
   - Convert to LOOP_ON_ITEMS

3. **Code Nodes**
   - Extract JavaScript code
   - Convert to CODE actions

### Phase 3: Complex Features
1. **Branching**
   - Convert Switch nodes to Routers
   - Handle multiple outputs

2. **Expression Translation**
   - Convert N8N expressions to ActivePieces format
   - Handle variable references

3. **Error Handling**
   - Map error handling patterns
   - Configure ActivePieces error handling

## Estimated Complexity

### Development Effort
- **Phase 1 (Basic)**: 2-3 weeks
  - Simple linear flows
  - Basic piece mapping
  - JSON parsing and conversion

- **Phase 2 (Advanced)**: 3-4 weeks
  - Conditional logic
  - Loops
  - Code nodes

- **Phase 3 (Complex)**: 4-6 weeks
  - Complex branching
  - Expression translation
  - Error handling

**Total Estimated Time**: 9-13 weeks for full implementation

### Challenges
1. **Piece Compatibility**: Not all N8N apps have ActivePieces equivalents
2. **Expression Language**: Different syntax requires translation
3. **Architecture Mismatch**: Graph → Tree conversion is complex
4. **Testing**: Need extensive testing with real N8N workflows

## Recommended Approach

### Option 1: Basic Import (Recommended for MVP)
- Support simple linear workflows
- Map common N8N apps to ActivePieces pieces
- Provide warnings for unsupported features
- Manual cleanup required for complex workflows

### Option 2: Full Converter
- Build comprehensive converter
- Handle most N8N features
- Expression translator
- Extensive testing

### Option 3: Hybrid Approach
- Start with Option 1
- Add features incrementally based on user demand
- Focus on most common N8N patterns first

## Technical Requirements

### New Components Needed
1. **N8N Parser**
   - Parse N8N JSON format
   - Extract nodes, connections, settings

2. **Node Converter**
   - Convert N8N nodes to ActivePieces actions/triggers
   - Handle piece mapping

3. **Graph to Tree Converter**
   - Convert N8N graph structure to ActivePieces tree
   - Handle branching and loops

4. **Expression Translator**
   - Convert N8N expressions to ActivePieces format
   - Handle variable references

5. **Piece Mapping Service**
   - Map N8N app names to ActivePieces pieces
   - Handle version compatibility

### Integration Points
- Extend `import-flow-dialog.tsx` to detect N8N format
- Add N8N import option to UI
- Create conversion service
- Update `ImportFlowRequest` if needed

## Conclusion

**Feasibility**: ✅ **YES** - Feasible with moderate to high complexity

**Recommended Approach**: Start with **Option 1 (Basic Import)** for MVP:
- Support simple linear workflows
- Map common N8N apps
- Provide clear warnings for unsupported features
- Iterate based on user feedback

**Key Benefits**:
- Access to N8N's large template library
- Better user experience for users migrating from N8N
- Competitive advantage in marketplace

**Key Risks**:
- Complex workflows may not convert perfectly
- Expression translation may have edge cases
- Piece compatibility varies
- Maintenance burden for converter

## Next Steps
1. **Proof of Concept**: Build basic converter for simple linear workflow
2. **Test with Real Templates**: Try converting popular N8N templates
3. **Identify Most Common Patterns**: Focus on patterns users actually use
4. **Prioritize Features**: Based on user feedback and template analysis

