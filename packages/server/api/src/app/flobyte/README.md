# Flobyte Integration

This package integrates Flobyte's canvas and execution engine into Activepieces.

## Overview

Flobyte is a graph-based AI workflow builder that uses React Flow for the canvas and a node-based execution engine. This integration brings Flobyte's capabilities into Activepieces as a separate, independent system.

## Architecture

### Backend Components

1. **FlobyteFlowService** - CRUD operations for Flobyte flows
2. **FlobyteExecutionService** - Executes Flobyte flows using the node pool
3. **FlobyteNodesPool** - Loads and manages Flobyte nodes from `flobyte-components`
4. **FlobyteController** - REST API endpoints for flows, nodes, and execution

### Frontend Components

1. **FlobyteCanvasPage** - Main canvas page for building flows
2. **NodePalette** - Sidebar showing available nodes
3. **FlobyteNode** - Custom node component with handles
4. **NodeConfigDialog** - Dialog for configuring node parameters

## Features

- ✅ Graph-based flow builder with React Flow
- ✅ Node palette with search and categorization
- ✅ Node creation, configuration, and deletion
- ✅ Flow saving and loading
- ✅ Flow execution engine
- ✅ Result display

## Usage

### Creating a Flow

1. Navigate to `/flobyte` in the UI
2. Click "New Flow"
3. Add nodes from the palette
4. Connect nodes with edges
5. Configure node parameters
6. Save the flow

### Executing a Flow

1. Open a saved flow
2. Click the "Run" button
3. View results in the info panel

### API Endpoints

- `GET /v1/flobyte/flows` - List flows
- `POST /v1/flobyte/flows` - Create flow
- `GET /v1/flobyte/flows/:id` - Get flow
- `PATCH /v1/flobyte/flows/:id` - Update flow
- `DELETE /v1/flobyte/flows/:id` - Delete flow
- `POST /v1/flobyte/flows/:id/run` - Execute flow
- `GET /v1/flobyte/nodes` - List available nodes
- `GET /v1/flobyte/nodes/:name` - Get node details
- `GET /v1/flobyte/credentials` - List available credentials

## Execution Engine

The execution engine:

1. Builds a dependency graph from nodes and edges
2. Finds starting nodes (nodes with no incoming edges)
3. Executes nodes in topological order
4. Passes data between connected nodes
5. Collects results from ending nodes

## Dependencies

- `flobyte-components` - Flobyte node library (optional, will work without it but no nodes available)
- `@xyflow/react` - React Flow canvas library

## Future Enhancements

- Streaming responses
- Memory/conversation history
- Variable substitution
- Parallel node execution
- Advanced error recovery
- Credential management UI

