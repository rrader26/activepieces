# How Plugins Work Within the Existing Application

## Architecture Overview

Plugins integrate seamlessly with Activepieces' existing Fastify-based architecture. They work **alongside** existing modules, not replacing them.

```
┌─────────────────────────────────────────────────────────┐
│              Activepieces Application                   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │         Fastify Instance (app)                   │  │
│  │                                                   │  │
│  │  ┌──────────────┐  ┌──────────────┐            │  │
│  │  │   Modules    │  │    Plugins    │            │  │
│  │  │              │  │               │            │  │
│  │  │ flowModule   │  │ CustomActions │            │  │
│  │  │ authModule   │  │ FlowAnalytics │            │  │
│  │  │ userModule   │  │ DataModel     │            │  │
│  │  │ ...          │  │ ...           │            │  │
│  │  └──────────────┘  └──────────────┘            │  │
│  │         │                  │                     │  │
│  │         └──────────┬───────┘                     │  │
│  │                    │                              │  │
│  │         ┌──────────▼──────────┐                  │  │
│  │         │  Shared Services     │                  │  │
│  │         │  - flowService        │                  │  │
│  │         │  - authenticationUtils│                 │  │
│  │         │  - databaseConnection │                 │  │
│  │         └───────────────────────┘                  │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Integration Points

### 1. Module Registration Pattern

**Existing Modules** (like `flowModule`, `authModule`):
```typescript
// packages/server/api/src/app/flows/flow.module.ts
export const flowModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(flowController, { prefix: '/v1/flows' })
    // ... register routes, services, etc.
}
```

**Plugin Module** (same pattern):
```typescript
// packages/server/api/src/app/plugins/plugin-module.ts
export const pluginModule: FastifyPluginAsyncTypebox = async (app) => {
    pluginManager = new PluginManager(app)
    // ... register plugin management endpoints
}
```

**Both are registered the same way:**
```typescript
// packages/server/api/src/app/app.ts
await app.register(flowModule)      // Existing module
await app.register(pluginModule)    // Plugin system
```

### 2. Plugin Lifecycle Within Application Startup

Here's what happens when the application starts:

```typescript
// 1. Application Setup (app.ts)
export const setupApp = async (app: FastifyInstance) => {
    // ... setup middleware, security, etc.
    
    // 2. Register all existing modules
    await app.register(flowModule)
    await app.register(authenticationModule)
    await app.register(userModule)
    // ... 20+ other modules
    
    // 3. Register plugin module (last, so plugins can use existing services)
    await app.register(pluginModule)
    //    ↓
    //    Inside pluginModule:
    //    - Creates PluginManager
    //    - Registers plugin management API endpoints
    //    - Loads example plugins (if enabled)
}
```

### 3. How Plugins Access Existing Services

Plugins have **full access** to the Fastify app instance, which means they can:

#### Access Existing Services
```typescript
export class CustomActionsPlugin extends ActivepiecesPlugin {
    async load(): Promise<void> {
        // Access existing services through this.app
        const flowService = require('../../flows/flow/flow.service').flowService
        const authUtils = require('../../authentication/authentication-utils').authenticationUtils
        
        // Use them in plugin routes
        this.app.post('/v1/plugins/custom-actions/bulk-update', async (request, reply) => {
            const userId = await authUtils.extractUserIdFromPrincipal(request.principal)
            // ... use flowService, etc.
        })
    }
}
```

#### Access Database
```typescript
export class MyPlugin extends ActivepiecesPlugin {
    async load(): Promise<void> {
        // Access TypeORM database connection
        const db = require('../../database/database-connection').databaseConnection()
        
        this.app.get('/v1/my-plugin/data', async () => {
            const repo = db.getRepository('flows')
            const flows = await repo.find()
            return flows
        })
    }
}
```

#### Use Existing Middleware
```typescript
export class MyPlugin extends ActivepiecesPlugin {
    async load(): Promise<void> {
        // Plugins automatically inherit all Fastify middleware
        // - Authentication (via preHandler hooks)
        // - RBAC (via rbacMiddleware)
        // - Security headers
        // - Rate limiting
        
        // This route automatically gets all middleware applied
        this.app.get('/v1/my-plugin/protected', async (request, reply) => {
            // request.principal is available (from auth middleware)
            // request.log is available (from Fastify)
            return { userId: request.principal.id }
        })
    }
}
```

### 4. Plugin Registration Flow

```
Application Start
    │
    ├─> Register Existing Modules
    │   ├─> flowModule
    │   ├─> authModule
    │   └─> ... (20+ modules)
    │
    └─> Register pluginModule
        │
        ├─> Create PluginManager
        │   └─> Stores reference to Fastify app
        │
        ├─> Register Plugin API Endpoints
        │   ├─> GET /v1/plugins
        │   ├─> GET /v1/plugins/:name
        │   └─> GET /v1/plugins/:name/routes
        │
        └─> Load Example Plugins (if enabled)
            │
            ├─> Import Plugin Class
            ├─> pluginManager.addPlugin(PluginClass)
            │   └─> Creates instance: new PluginClass(app)
            │       └─> Plugin gets reference to Fastify app
            │
            └─> pluginManager.loadPlugin('plugin-name')
                ├─> Resolve dependencies (if any)
                ├─> Call plugin.beforeLoad()
                ├─> Call plugin.load()
                │   └─> Plugin registers routes/services
                └─> Mark as loaded
```

### 5. Real Example: Custom Actions Plugin

Let's see how `CustomActionsPlugin` integrates:

```typescript
// packages/server/api/src/app/plugins/examples/custom-actions-plugin.example.ts
export class CustomActionsPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'custom-actions',
        version: '1.0.0',
    }

    async load(): Promise<void> {
        // 1. Import existing services
        const flowService = require('../../flows/flow/flow.service').flowService
        const authUtils = require('../../authentication/authentication-utils').authenticationUtils
        
        // 2. Register new routes (using existing middleware automatically)
        this.app.post('/v1/plugins/custom-actions/bulk-update', {
            // Schema validation (using existing TypeBox setup)
            schema: { /* ... */ }
        }, async (request, reply) => {
            // 3. Use existing services
            const userId = await authUtils.extractUserIdFromPrincipal(request.principal)
            
            // 4. Use existing flowService
            await flowService(request.log).update({
                id: flowId,
                userId,
                projectId: request.principal.projectId,
                // ...
            })
        })
    }
}
```

**What happens:**
1. Plugin registers route: `/v1/plugins/custom-actions/bulk-update`
2. Route automatically gets:
   - Authentication middleware (checks `request.principal`)
   - RBAC middleware (checks permissions)
   - Security headers
   - Rate limiting
   - Logging
3. Plugin uses existing `flowService` and `authenticationUtils`
4. Everything works seamlessly!

### 6. Plugin vs Module: Key Differences

| Aspect | Existing Modules | Plugins |
|--------|-----------------|---------|
| **Registration** | `await app.register(module)` | `await pluginManager.addPlugin(PluginClass)` |
| **Lifecycle** | Loaded at startup | Can be loaded/unloaded dynamically |
| **Dependencies** | Implicit (import order) | Explicit (declared in metadata) |
| **Discovery** | Manual import | Automatic discovery possible |
| **Configuration** | Hardcoded | Environment variables + programmatic |
| **API** | No management API | REST API for management |
| **Testing** | Integration tests | Dedicated test helpers |

### 7. How Plugins Can Extend Existing Modules

Plugins can extend existing functionality:

```typescript
export class FlowEnhancementPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flow-enhancement',
        version: '1.0.0',
    }

    async load(): Promise<void> {
        // Option 1: Add new routes alongside existing ones
        this.app.post('/v1/flows/:id/export', async (request, reply) => {
            // Extends flowModule functionality
        })
        
        // Option 2: Hook into existing routes (via Fastify hooks)
        this.app.addHook('onRequest', async (request, reply) => {
            if (request.url.startsWith('/v1/flows')) {
                // Add custom logic to all flow routes
            }
        })
        
        // Option 3: Use existing services to add features
        const flowService = require('../../flows/flow/flow.service').flowService
        // Add custom methods or wrap existing ones
    }
}
```

### 8. Plugin Isolation and Safety

**Plugins are isolated:**
- Each plugin gets its own instance
- Plugins can't directly modify other plugins
- Dependencies are explicit and managed

**But they share:**
- Fastify app instance (for routes, hooks, etc.)
- Database connection
- Services (via imports)
- Middleware stack

**Safety features:**
- Plugin errors don't crash the app (caught and logged)
- Plugins can be disabled without code changes
- Plugin dependencies are validated before loading

### 9. Example: Plugin Using Multiple Existing Services

```typescript
export class AnalyticsPlugin extends ActivepiecesPlugin {
    async load(): Promise<void> {
        // Access multiple existing services
        const flowService = require('../../flows/flow/flow.service').flowService
        const flowRunService = require('../../flows/flow-run/flow-run-service').flowRunService
        const db = require('../../database/database-connection').databaseConnection()
        
        // Create analytics endpoint
        this.app.get('/v1/plugins/analytics/dashboard', async (request) => {
            // Use flowService
            const flows = await flowService(request.log).list({
                projectId: request.principal.projectId,
            })
            
            // Use flowRunService
            const runs = await flowRunService(request.log).list({
                projectId: request.principal.projectId,
            })
            
            // Use database directly
            const stats = await db.query(`
                SELECT COUNT(*) as total FROM flow_run
                WHERE project_id = $1
            `, [request.principal.projectId])
            
            return { flows, runs, stats }
        })
    }
}
```

### 10. Plugin Module Registration Order

The plugin module is registered **last** in `app.ts` for good reasons:

```typescript
// 1. Core infrastructure first
await app.register(rateLimitModule)
await app.register(authenticationModule)

// 2. Business modules
await app.register(flowModule)
await app.register(userModule)
// ... all other modules

// 3. Plugin system LAST
await app.register(pluginModule)
```

**Why last?**
- Plugins can safely import and use all existing modules
- All services are initialized and ready
- All middleware is set up
- Plugins can extend existing functionality

### 11. Accessing Plugin Manager from Other Modules

Other modules can access the plugin manager if needed:

```typescript
// In any module
export const someModule: FastifyPluginAsyncTypebox = async (app) => {
    // Access plugin manager (if plugin module is loaded)
    const pluginManager = (app as any).pluginManager as PluginManager | undefined
    
    if (pluginManager) {
        const plugin = pluginManager.getPlugin('some-plugin')
        // Use plugin functionality
    }
}
```

### 12. Plugin Routes and Existing Routes

Plugin routes coexist with existing routes:

```
Existing Routes:              Plugin Routes:
/v1/flows                     /v1/plugins/custom-actions/bulk-update
/v1/flows/:id                 /v1/plugins/analytics/dashboard
/v1/users                      /v1/plugins/my-plugin/hello
/v1/auth/login

All routes share:
- Same middleware stack
- Same authentication
- Same security
- Same logging
```

## Summary

**Plugins work within the existing application by:**

1. ✅ **Using the same Fastify module pattern** - Plugins are Fastify plugins
2. ✅ **Accessing existing services** - Via `this.app` and imports
3. ✅ **Inheriting all middleware** - Authentication, RBAC, security, etc.
4. ✅ **Coexisting with modules** - No conflicts, same routing system
5. ✅ **Extending functionality** - Can add routes, hooks, services
6. ✅ **Dynamic loading** - Can be loaded/unloaded without restart
7. ✅ **Dependency management** - Explicit dependencies, automatic resolution

**The plugin system is additive** - it doesn't replace existing modules, it extends them!

