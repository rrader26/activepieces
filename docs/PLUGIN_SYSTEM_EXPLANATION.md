# How Plugin System Works in Activepieces

## Overview

The plugin system allows you to extend Activepieces with new functionality without modifying core code. Think of it like WordPress plugins - you can install, enable, disable, and uninstall plugins dynamically.

## Architecture

```
┌─────────────────────────────────────────┐
│         Activepieces App               │
│  (Fastify + Existing Modules)          │
└─────────────────────────────────────────┘
                  │
                  │ uses
                  ▼
┌─────────────────────────────────────────┐
│         Plugin Manager                  │
│  - Manages plugin lifecycle             │
│  - Handles dependencies                 │
│  - Registers plugins with Fastify       │
└─────────────────────────────────────────┘
                  │
                  │ manages
                  ▼
┌─────────────────────────────────────────┐
│         Plugins                         │
│  - SimpleExamplePlugin                  │
│  - DataModelPlugin                      │
│  - PageBuilderPlugin                    │
│  - Custom plugins...                    │
└─────────────────────────────────────────┘
```

## How It Works

### 1. Plugin Lifecycle

```typescript
class MyPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'my-plugin',
        version: '1.0.0'
    }

    async afterAdd() {
        // Called when plugin is added (not loaded yet)
        // Good for initialization
    }

    async beforeLoad() {
        // Called before load()
        // Good for setup
    }

    async load() {
        // Main method - register routes, services, etc.
        this.app.get('/api/my-plugin/endpoint', ...)
    }

    async unload() {
        // Cleanup when plugin is removed
    }
}
```

### 2. Integration with Fastify

Plugins work seamlessly with Fastify's existing plugin system:

```typescript
// In your plugin's load() method:
async load() {
    // Register routes directly
    this.app.get('/api/my-plugin/hello', async (request, reply) => {
        return { message: 'Hello from plugin!' }
    })

    // Or register a full Fastify plugin
    this.registerRoutes(async (app) => {
        app.get('/hello', async () => ({ message: 'Hello' }))
    }, { prefix: '/api/my-plugin' })
}
```

### 3. Dependency Management

Plugins can depend on other plugins:

```typescript
metadata = {
    name: 'my-plugin',
    dependencies: ['data-model-plugin', 'auth-plugin']
}
```

The PluginManager automatically loads dependencies first.

### 4. Using Plugins

```typescript
// In app.ts or any module:
import { pluginManager } from './plugins/plugin-module'
import { MyPlugin } from './plugins/my-plugin'

// Add plugin
await pluginManager.addPlugin(MyPlugin)

// Load plugin (loads dependencies automatically)
await pluginManager.loadPlugin('my-plugin')

// Use plugin
const plugin = pluginManager.getPlugin('my-plugin')
```

## Real-World Example

### Creating a Custom Dashboard Plugin

```typescript
export class DashboardPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'custom-dashboard',
        version: '1.0.0',
        dependencies: ['data-model-plugin'] // Needs data models
    }

    async load() {
        // Register dashboard API
        this.app.get('/api/dashboard/stats', async (request, reply) => {
            // Get data from data model plugin
            const dataModelPlugin = this.getPlugin('data-model-plugin')
            
            return {
                totalFlows: await this.getFlowCount(),
                activeRuns: await this.getActiveRuns(),
                // ... more stats
            }
        })

        // Register dashboard page route
        this.app.get('/dashboard', async (request, reply) => {
            // Return dashboard HTML or redirect to React page
        })
    }
}
```

## Benefits

1. **Modularity**: Each feature is self-contained
2. **Extensibility**: Add features without touching core code
3. **Maintainability**: Easier to update/remove features
4. **Third-party**: Allow community plugins
5. **Testing**: Test plugins in isolation

## Migration Path

### Current System (Module-based)
```typescript
// app.ts
await app.register(flowModule)
await app.register(authenticationModule)
```

### With Plugin System (Hybrid)
```typescript
// app.ts
await app.register(flowModule) // Keep existing modules
await app.register(authenticationModule)

// Add plugin system
await app.register(pluginModule)

// Load plugins
await pluginManager.addPlugin(CustomDashboardPlugin)
await pluginManager.loadPlugin('custom-dashboard')
```

### Future (Full Plugin System)
```typescript
// All features as plugins
await pluginManager.addPlugin(FlowPlugin)
await pluginManager.addPlugin(AuthenticationPlugin)
await pluginManager.addPlugin(CustomDashboardPlugin)
await pluginManager.loadAllPlugins()
```

## Integration with Data Models & Page Builder

### Data Model Plugin
```typescript
export class CollectionManagerPlugin extends ActivepiecesPlugin {
    async load() {
        // Register collection management API
        this.app.post('/api/collections', async (request, reply) => {
            // Create new collection
        })
    }
}
```

### Page Builder Plugin
```typescript
export class PageBuilderPlugin extends ActivepiecesPlugin {
    metadata = {
        dependencies: ['collection-manager'] // Needs collections
    }

    async load() {
        // Register page builder API
        this.app.post('/api/pages', async (request, reply) => {
            // Create new page with blocks
        })
    }
}
```

## Next Steps

1. **Enable Plugin Module**: Add to `app.ts`
2. **Create First Plugin**: Start with a simple example
3. **Test Integration**: Verify plugins work with existing code
4. **Build Data Model Plugin**: Port collection system
5. **Build Page Builder Plugin**: Port visual builder

## Questions?

- **Q: Will plugins break existing code?**  
  A: No, plugins are additive. Existing modules continue to work.

- **Q: Can plugins access existing services?**  
  A: Yes, plugins have full access to the Fastify app instance.

- **Q: How do plugins interact with each other?**  
  A: Through the `getPlugin()` method or shared services.

- **Q: Can we uninstall plugins?**  
  A: Yes, `pluginManager.unloadPlugin()` removes a plugin.

