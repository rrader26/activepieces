# Available Plugins in Activepieces

## Understanding the Difference

### Modules vs Pieces vs Plugins

**Modules** (Core Functionality):
- Fastify modules that provide core features
- Examples: `flowModule`, `authModule`, `userModule`
- Built into the application
- Cannot be disabled/removed easily
- Located in: `packages/server/api/src/app/*/`

**Pieces** (Workflow Components):
- Actions and triggers for building flows
- Examples: Gmail piece, Slack piece, HTTP piece
- Used by end users in the flow builder
- Located in: `packages/pieces/community/*/`
- Installed as npm packages

**Plugins** (Platform Extensions):
- Extend the platform itself (not workflow components)
- Add new API endpoints, features, or functionality
- Can be loaded/unloaded dynamically
- Located in: `packages/server/api/src/app/plugins/examples/`
- Extend Activepieces capabilities

## Currently Available Plugins

### ✅ Loaded by Default (3 plugins)

These plugins are automatically loaded when the application starts:

#### 1. **Simple Example Plugin** (`simple-example`)
- **Purpose**: Basic demonstration of plugin capabilities
- **Endpoints**:
  - `GET /v1/plugins/simple-example/hello` - Hello world endpoint
  - `POST /v1/plugins/simple-example/echo` - Echo endpoint
- **Status**: ✅ Loaded
- **File**: `packages/server/api/src/app/plugins/examples/simple-plugin.example.ts`

#### 2. **Flow Analytics Plugin** (`flow-analytics`)
- **Purpose**: Analytics and statistics for flows
- **Endpoints**:
  - `GET /v1/plugins/flow-analytics/stats` - Flow statistics
  - `GET /v1/plugins/flow-analytics/performance` - Performance metrics
- **Features**:
  - Total flows count
  - Enabled/disabled breakdown
  - Flows by folder
- **Status**: ✅ Loaded
- **File**: `packages/server/api/src/app/plugins/examples/flow-analytics-plugin.example.ts`

#### 3. **Custom Actions Plugin** (`custom-actions`)
- **Purpose**: Bulk operations and flow management
- **Endpoints**:
  - `POST /v1/plugins/custom-actions/bulk-update` - Bulk enable/disable flows
  - `POST /v1/plugins/custom-actions/duplicate` - Duplicate flows
- **Features**:
  - Bulk flow status updates
  - Flow duplication with custom names
- **Status**: ✅ Loaded
- **File**: `packages/server/api/src/app/plugins/examples/custom-actions-plugin.example.ts`

### 📦 Available but Not Loaded (2 plugins)

These plugins exist but are not automatically loaded:

#### 4. **Data Model Plugin** (`data-model`)
- **Purpose**: Demonstrates data model extensions
- **Status**: ⏳ Available but not loaded
- **File**: `packages/server/api/src/app/plugins/examples/data-model-plugin.example.ts`
- **Note**: This is a placeholder for future data model features

#### 5. **Page Builder Plugin** (`page-builder`)
- **Purpose**: Demonstrates page builder capabilities
- **Status**: ⏳ Available but not loaded
- **File**: `packages/server/api/src/app/plugins/examples/page-builder-plugin.example.ts`
- **Note**: This is a placeholder for future page builder features

## Plugin Management API

All plugins can be managed via REST API:

### List All Plugins
```http
GET /v1/plugins
```

Response:
```json
{
  "plugins": [
    {
      "name": "simple-example",
      "version": "1.0.0",
      "description": "A simple example plugin",
      "loaded": true
    },
    {
      "name": "flow-analytics",
      "version": "1.0.0",
      "description": "Add analytics and statistics for flows",
      "loaded": true
    },
    {
      "name": "custom-actions",
      "version": "1.0.0",
      "description": "Add custom flow actions like bulk operations",
      "loaded": true
    }
  ],
  "total": 3,
  "loaded": 3
}
```

### Get Plugin Details
```http
GET /v1/plugins/:name
```

### Get Plugin Routes
```http
GET /v1/plugins/:name/routes
```

## How to Load Additional Plugins

### Option 1: Modify plugin-module.ts

Add to `packages/server/api/src/app/plugins/plugin-module.ts`:

```typescript
// Load data model plugin
const { DataModelExamplePlugin } = await import('./examples/data-model-plugin.example')
await pluginManager.addPlugin(DataModelExamplePlugin)
await pluginManager.loadPlugin('data-model')
```

### Option 2: Use Plugin Discovery

```typescript
import { PluginDiscovery } from './plugins/plugin-discovery'

const discovery = new PluginDiscovery(app, pluginManager)
await discovery.discoverAndLoad({
    directories: ['./plugins', './custom-plugins'],
    recursive: true,
})
```

### Option 3: Programmatic Loading

```typescript
import { pluginManager } from './plugins/plugin-module'
import { MyCustomPlugin } from './my-custom-plugin'

await pluginManager.addPlugin(MyCustomPlugin)
await pluginManager.loadPlugin('my-custom-plugin')
```

## Creating Your Own Plugins

You can create custom plugins that are separate from modules and pieces:

### Example: Custom Plugin

```typescript
// packages/server/api/src/app/plugins/my-custom-plugin.ts
import { ActivepiecesPlugin } from './activepieces-plugin'

export class MyCustomPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'my-custom-plugin',
        version: '1.0.0',
        description: 'My custom platform extension',
    }
    
    async load(): Promise<void> {
        // Add custom API endpoints
        this.app.get('/v1/plugins/my-plugin/feature', async (request, reply) => {
            return { feature: 'custom functionality' }
        })
        
        // Extend existing functionality
        // Add new services
        // Integrate with external systems
    }
}
```

## Plugin vs Module vs Piece Comparison

| Feature | Module | Piece | Plugin |
|---------|--------|-------|--------|
| **Purpose** | Core functionality | Workflow component | Platform extension |
| **Location** | `app/*/` | `pieces/community/*/` | `plugins/examples/*/` |
| **User-facing** | Backend only | Flow builder UI | API endpoints |
| **Dynamic** | Static | Installed via npm | Load/unload at runtime |
| **Examples** | flowModule, authModule | Gmail, Slack, HTTP | Analytics, Custom Actions |
| **Extends** | Core app | Workflows | Platform features |

## Current Plugin Ecosystem

### ✅ Production Ready
- Simple Example Plugin
- Flow Analytics Plugin
- Custom Actions Plugin

### 🚧 In Development
- Data Model Plugin (placeholder)
- Page Builder Plugin (placeholder)

### 📝 Available for Creation
- Custom business logic plugins
- Integration plugins
- Feature extension plugins
- Third-party service plugins

## Next Steps

1. **Use existing plugins**: The 3 loaded plugins are ready to use
2. **Create custom plugins**: Follow the examples to build your own
3. **Load additional plugins**: Use the plugin discovery or manual loading
4. **Extend functionality**: Plugins can add features beyond what modules provide

## Summary

**Currently Available Plugins (not modules or pieces):**

1. ✅ **simple-example** - Basic plugin demo
2. ✅ **flow-analytics** - Flow statistics and analytics
3. ✅ **custom-actions** - Bulk operations and flow duplication
4. ⏳ **data-model** - Data model extensions (placeholder)
5. ⏳ **page-builder** - Page builder features (placeholder)

**Total**: 5 plugins available, 3 loaded by default

All plugins are separate from:
- **Modules** (core Fastify modules)
- **Pieces** (workflow actions/triggers)

They extend the **platform itself** rather than being workflow components.

