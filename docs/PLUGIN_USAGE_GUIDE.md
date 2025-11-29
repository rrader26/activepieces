# How Plugins Are Utilized in Activepieces

## Overview

Plugins in Activepieces are designed to **extend and enhance** the system without modifying core code. They can:
- Add new features
- Extend existing features
- Integrate with external services
- Customize workflows
- Add UI components

## Integration Points

### 1. **Extending Existing Features**

Plugins can hook into existing Activepieces features:

#### Example: Flow Analytics Plugin
```typescript
export class FlowAnalyticsPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flow-analytics',
        version: '1.0.0',
        dependencies: [] // Could depend on data-model plugin
    }

    async load() {
        // Add analytics endpoints
        this.app.get('/v1/plugins/flow-analytics/stats', async (request) => {
            // Use existing flowService
            const flows = await flowService(request.log).list({
                projectId: request.principal.projectId
            })
            
            // Calculate analytics
            return {
                totalFlows: flows.data.length,
                activeFlows: flows.data.filter(f => f.status === FlowStatus.ENABLED).length,
                // ... more stats
            }
        })

        // Add webhook to track flow runs
        this.app.post('/v1/plugins/flow-analytics/track', async (request) => {
            // Store analytics data
            // Could use data model plugin to store in custom collection
        })
    }
}
```

#### Example: Custom Flow Actions Plugin
```typescript
export class CustomFlowActionsPlugin extends ActivepiecesPlugin {
    async load() {
        // Add custom flow operations
        this.app.post('/v1/plugins/custom-actions/duplicate-flow', async (request) => {
            const { flowId } = request.body
            const flow = await flowService(request.log).getOnePopulatedOrThrow({
                id: flowId,
                projectId: request.principal.projectId
            })
            
            // Custom duplication logic
            return await flowService(request.log).create({
                projectId: request.principal.projectId,
                displayName: `${flow.displayName} (Copy)`,
                // ... copy flow data
            })
        })
    }
}
```

### 2. **Adding New Data Models**

When the Data Model plugin is implemented, plugins can create custom collections:

#### Example: Flow Metadata Plugin
```typescript
export class FlowMetadataPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flow-metadata',
        dependencies: ['data-model-plugin']
    }

    async load() {
        // Create custom collection for flow metadata
        const metadataCollection = this.getPlugin('data-model-plugin')
            .createCollection({
                name: 'flow-metadata',
                fields: [
                    { name: 'flowId', type: 'relation', target: 'flows' },
                    { name: 'tags', type: 'array' },
                    { name: 'customData', type: 'json' },
                    { name: 'priority', type: 'number' }
                ]
            })

        // Add API endpoints
        this.app.post('/v1/plugins/flow-metadata', async (request) => {
            return await metadataCollection.create(request.body)
        })

        this.app.get('/v1/plugins/flow-metadata/:flowId', async (request) => {
            return await metadataCollection.findOne({
                flowId: request.params.flowId
            })
        })
    }
}
```

### 3. **Adding UI Components (Page Builder)**

When the Page Builder plugin is implemented, plugins can add custom blocks:

#### Example: Custom Dashboard Plugin
```typescript
export class CustomDashboardPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'custom-dashboard',
        dependencies: ['page-builder-plugin', 'data-model-plugin']
    }

    async load() {
        // Register custom dashboard blocks
        const pageBuilder = this.getPlugin('page-builder-plugin')
        
        pageBuilder.registerBlock({
            name: 'flow-analytics-chart',
            component: FlowAnalyticsChart,
            settings: {
                title: 'Flow Analytics',
                dataSource: 'flow-runs'
            }
        })

        pageBuilder.registerBlock({
            name: 'flow-list-custom',
            component: CustomFlowList,
            settings: {
                filters: ['status', 'tags'],
                sortBy: 'updated'
            }
        })
    }
}
```

### 4. **Integrating External Services**

Plugins can connect to external APIs and services:

#### Example: Slack Notifications Plugin
```typescript
export class SlackNotificationsPlugin extends ActivepiecesPlugin {
    async load() {
        // Store Slack webhook configuration
        this.app.post('/v1/plugins/slack/configure', async (request) => {
            // Store in database or use data model plugin
        })

        // Send notifications when flows fail
        // This would hook into flow run events
        this.app.post('/v1/plugins/slack/notify', async (request) => {
            const { flowRunId, message } = request.body
            // Send to Slack webhook
        })
    }
}
```

### 5. **Extending Authentication**

Plugins can add custom authentication methods:

#### Example: SSO Plugin
```typescript
export class CustomSSOPlugin extends ActivepiecesPlugin {
    async load() {
        // Add custom SSO endpoint
        this.app.get('/v1/plugins/sso/login', async (request, reply) => {
            // Custom SSO logic
            // Redirect to external provider
        })

        this.app.get('/v1/plugins/sso/callback', async (request, reply) => {
            // Handle SSO callback
            // Create/update user
            // Return JWT token
        })
    }
}
```

## Real-World Use Cases

### Use Case 1: Custom Reporting
**Plugin**: `custom-reporting`
- Creates custom collections for report data
- Adds API endpoints for generating reports
- Provides page builder blocks for report dashboards
- Integrates with existing flow run data

### Use Case 2: Advanced Workflow Features
**Plugin**: `workflow-enhancements`
- Adds flow versioning UI
- Implements flow templates marketplace
- Adds flow approval workflows
- Extends flow sharing capabilities

### Use Case 3: Integration Hub
**Plugin**: `integration-hub`
- Connects to external services (Zapier, Make.com)
- Syncs flows between platforms
- Provides unified API for multiple services
- Manages integration credentials

### Use Case 4: Custom Branding Extensions
**Plugin**: `advanced-branding`
- Extends custom branding with more options
- Adds custom CSS editor
- Provides theme marketplace
- Implements white-label features

### Use Case 5: Analytics & Monitoring
**Plugin**: `advanced-analytics`
- Tracks detailed flow performance
- Provides custom metrics
- Creates analytics dashboards
- Integrates with monitoring tools (Datadog, New Relic)

## How Plugins Access Existing Services

Plugins have full access to the Fastify app instance, which means they can:

### 1. Use Existing Services
```typescript
async load() {
    // Access existing services through the app
    const flowService = flowService(this.logger)
    const userService = userService(this.logger)
    
    // Use them in your plugin
    this.app.get('/v1/plugins/my-plugin/flows', async (request) => {
        return await flowService.list({
            projectId: request.principal.projectId
        })
    })
}
```

### 2. Register New Routes
```typescript
async load() {
    // Add new API endpoints
    this.app.get('/v1/plugins/my-plugin/endpoint', async (request) => {
        // Your logic here
    })
    
    // Add new controllers
    await this.app.register(myController, { prefix: '/v1/plugins/my-plugin' })
}
```

### 3. Add Hooks
```typescript
async load() {
    // Add hooks to existing routes
    this.app.addHook('onRequest', async (request, reply) => {
        // Custom logic for all requests
    })
    
    // Add hooks to specific routes
    this.app.addHook('preHandler', async (request, reply) => {
        // Custom logic before handlers
    })
}
```

### 4. Access Database
```typescript
async load() {
    // Access TypeORM repositories
    const flowRepo = appDataSource.getRepository(Flow)
    
    // Or use existing services that handle database access
    const flows = await flowService(this.logger).list({...})
}
```

## Plugin Lifecycle Integration

### When Plugins Load
1. **afterAdd()** - Plugin is registered but not loaded
   - Good for: Initialization, dependency checks
   
2. **beforeLoad()** - Before routes are registered
   - Good for: Database setup, service initialization
   
3. **load()** - Main loading phase
   - Good for: Registering routes, services, hooks
   
4. **unload()** - Cleanup when plugin is removed
   - Good for: Closing connections, cleanup

## Example: Complete Plugin

Here's a complete example showing how a plugin integrates:

```typescript
export class FlowTagsPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flow-tags',
        version: '1.0.0',
        description: 'Add tags to flows for better organization',
        dependencies: [] // Could depend on data-model-plugin
    }

    async beforeLoad() {
        // Setup database tables/collections if needed
        // Initialize services
    }

    async load() {
        // Add tag management endpoints
        this.app.post('/v1/plugins/flow-tags', async (request) => {
            const { flowId, tags } = request.body
            // Store tags (could use data model plugin)
            return { success: true }
        })

        this.app.get('/v1/plugins/flow-tags/:flowId', async (request) => {
            // Get tags for a flow
            return { tags: [] }
        })

        // Extend flow list to include tags
        this.app.get('/v1/flows', async (request, reply, done) => {
            // Intercept existing flow list
            // Add tags to response
            // Or use a hook instead
        })

        // Add UI endpoint for tag suggestions
        this.app.get('/v1/plugins/flow-tags/suggestions', async (request) => {
            // Return popular tags
            return { suggestions: [] }
        })
    }

    async unload() {
        // Cleanup if needed
    }
}
```

## Frontend Integration

Plugins can also provide frontend components:

### 1. React Components
```typescript
// Frontend plugin component
export function FlowTagsComponent({ flowId }: { flowId: string }) {
    const { data: tags } = useQuery({
        queryKey: ['flow-tags', flowId],
        queryFn: () => api.get(`/v1/plugins/flow-tags/${flowId}`)
    })
    
    return <div>{/* Tag UI */}</div>
}
```

### 2. Extending Existing UI
Plugins can inject components into existing pages:
- Add tabs to flow detail page
- Add sections to settings
- Add menu items
- Add dashboard widgets

## Plugin Ecosystem Vision

### Phase 1: Core Plugins (Current)
- Simple example plugins
- Basic functionality

### Phase 2: Data Model Plugin
- Dynamic collections
- Custom fields
- Relations

### Phase 3: Page Builder Plugin
- Visual page builder
- Custom blocks
- Dashboard creation

### Phase 4: Plugin Marketplace
- Community plugins
- Plugin discovery
- Plugin installation UI
- Plugin ratings/reviews

## Next Steps

1. **Create your first plugin** - Start with something simple
2. **Use existing services** - Leverage flowService, userService, etc.
3. **Add custom endpoints** - Extend the API
4. **Integrate with data models** - When data model plugin is ready
5. **Build UI components** - When page builder is ready

## Questions?

- **Q: Can plugins modify existing routes?**
  A: Plugins can add hooks to existing routes, but shouldn't modify core routes directly.

- **Q: Can plugins access the database?**
  A: Yes, through TypeORM repositories or existing services.

- **Q: Can plugins add frontend routes?**
  A: Yes, by registering routes in the React router (future feature).

- **Q: How do plugins interact with each other?**
  A: Through the `getPlugin()` method or shared services.

- **Q: Can plugins be uninstalled?**
  A: Yes, via `pluginManager.unloadPlugin()`.

The plugin system is designed to be **extensible, modular, and powerful** - allowing you to add any functionality you need without touching core code!

