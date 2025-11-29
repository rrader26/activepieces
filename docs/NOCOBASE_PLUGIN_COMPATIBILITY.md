# NocoBase Plugin Compatibility

## Current Status: ❌ **Not Directly Compatible**

NocoBase plugins **cannot be loaded directly** into Activepieces without an adapter layer. Here's why and what we can do about it.

## Key Differences

### 1. Framework Differences

| Aspect | NocoBase | Activepieces |
|--------|----------|--------------|
| **Framework** | Koa | Fastify |
| **App Type** | `Application` (Koa) | `FastifyInstance` |
| **Plugin Base** | `Plugin` from `@nocobase/server` | `ActivepiecesPlugin` |
| **Routing** | Koa router | Fastify routes |
| **Middleware** | Koa middleware | Fastify hooks |

### 2. Plugin Structure Comparison

**NocoBase Plugin:**
```typescript
// NocoBase plugin structure
import { Plugin } from '@nocobase/server'

export default class MyNocoBasePlugin extends Plugin {
  constructor(app: Application, options?: any) {
    super(app, options)
    // app is Koa Application
  }
  
  async load() {
    // Uses Koa-specific APIs
    this.app.use(async (ctx, next) => {
      // Koa middleware
    })
    
    // Access NocoBase-specific features
    this.app.db.collection('users')
    this.app.pm.get('other-plugin')
  }
}
```

**Activepieces Plugin:**
```typescript
// Activepieces plugin structure
import { ActivepiecesPlugin } from './activepieces-plugin'

export class MyActivepiecesPlugin extends ActivepiecesPlugin {
  metadata = { name: 'my-plugin', version: '1.0.0' }
  
  constructor(app: FastifyInstance) {
    super(app)
    // app is FastifyInstance
  }
  
  async load() {
    // Uses Fastify-specific APIs
    this.app.get('/route', async (request, reply) => {
      // Fastify route handler
    })
    
    // Access Activepieces services
    const flowService = require('../../flows/flow/flow.service').flowService
  }
}
```

### 3. Application API Differences

**NocoBase Application provides:**
- `app.db` - Database (Sequelize)
- `app.pm` - Plugin Manager
- `app.resourcer` - Resource manager
- `app.acl` - Access control
- `app.i18n` - Internationalization
- Koa middleware system

**Activepieces Fastify provides:**
- `app.log` - Logging
- `app.register()` - Plugin registration
- `app.get/post/etc()` - Route registration
- Fastify hooks system
- TypeORM database (different API)

## Solution Options

### Option 1: Create NocoBase Plugin Adapter ⭐ (Recommended)

Create an adapter that wraps NocoBase plugins and translates between Koa and Fastify:

```typescript
// packages/server/api/src/app/plugins/nocobase-adapter.ts
import { Plugin as NocoBasePlugin } from '@nocobase/server'
import { Application as NocoBaseApp } from '@nocobase/server'
import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from './activepieces-plugin'

/**
 * Adapter that allows NocoBase plugins to run in Activepieces
 */
export class NocoBasePluginAdapter extends ActivepiecesPlugin {
    private nocobasePlugin: NocoBasePlugin
    private nocobaseApp: NocoBaseApp
    
    constructor(
        fastifyApp: FastifyInstance,
        NocoBasePluginClass: new (app: NocoBaseApp, options?: any) => NocoBasePlugin
    ) {
        super(fastifyApp)
        
        // Create a NocoBase Application adapter
        this.nocobaseApp = this.createNocoBaseAppAdapter(fastifyApp)
        
        // Instantiate the NocoBase plugin
        this.nocobasePlugin = new NocoBasePluginClass(this.nocobaseApp)
    }
    
    get metadata() {
        return {
            name: this.nocobasePlugin.name || 'nocobase-plugin',
            version: this.nocobasePlugin.options?.version || '1.0.0',
            description: this.nocobasePlugin.options?.description,
        }
    }
    
    async load(): Promise<void> {
        // Load the NocoBase plugin
        await this.nocobasePlugin.load()
        
        // Translate NocoBase routes to Fastify routes
        this.translateRoutes()
    }
    
    private createNocoBaseAppAdapter(fastifyApp: FastifyInstance): NocoBaseApp {
        // Create a minimal NocoBase Application that wraps Fastify
        // This is complex and requires implementing many NocoBase APIs
        return {
            // Minimal implementation
            db: this.translateDatabase(fastifyApp),
            pm: this.translatePluginManager(fastifyApp),
            // ... other required APIs
        } as NocoBaseApp
    }
    
    private translateRoutes(): void {
        // Translate Koa routes to Fastify routes
        // This requires intercepting NocoBase's route registration
    }
    
    private translateDatabase(fastifyApp: FastifyInstance) {
        // Translate TypeORM to Sequelize API
        // Or provide a compatibility layer
    }
}
```

**Challenges:**
- Complex - requires implementing many NocoBase APIs
- Performance overhead from translation layer
- May not support all NocoBase features
- Maintenance burden

### Option 2: Port NocoBase Plugins ⭐⭐ (Better Approach)

Instead of trying to run NocoBase plugins directly, **port them** to Activepieces:

**Steps:**
1. Take NocoBase plugin code
2. Rewrite to use ActivepiecesPlugin base class
3. Replace Koa APIs with Fastify APIs
4. Replace NocoBase services with Activepieces equivalents
5. Test and adapt

**Example: Porting a Simple NocoBase Plugin**

```typescript
// Original NocoBase plugin
export default class NocoBaseExamplePlugin extends Plugin {
  async load() {
    this.app.use(async (ctx, next) => {
      ctx.body = { message: 'Hello from NocoBase plugin' }
    })
  }
}

// Ported to Activepieces
export class ActivepiecesExamplePlugin extends ActivepiecesPlugin {
  metadata = { name: 'example-plugin', version: '1.0.0' }
  
  async load() {
    this.app.get('/v1/example/hello', async (request, reply) => {
      return { message: 'Hello from Activepieces plugin' }
    })
  }
}
```

**Benefits:**
- Cleaner integration
- Better performance
- Full access to Activepieces features
- Easier to maintain

### Option 3: Hybrid Approach ⭐⭐⭐ (Best for Complex Plugins)

For complex NocoBase plugins (like workflow, collections), create **compatibility layers**:

1. **Port the core concepts** (not the plugin itself)
2. **Adapt the APIs** to work with Fastify
3. **Reuse the business logic** where possible

**Example: Collection Manager Plugin**

Instead of trying to run NocoBase's collection manager plugin directly:
1. Port the Collection class and concepts
2. Adapt it to work with TypeORM (instead of Sequelize)
3. Create an Activepieces plugin that provides similar functionality

## What We Can Do Now

### ✅ Already Possible: Port Concepts

We can **port concepts and patterns** from NocoBase plugins:

1. **Plugin Architecture** ✅ (Already done)
   - We've ported the plugin lifecycle
   - We've ported dependency management
   - We've ported plugin discovery

2. **Data Model Concepts** (Next phase)
   - Port Collection system
   - Port Field types
   - Adapt to TypeORM

3. **Page Builder Concepts** (Future)
   - Port Schema Component system
   - Port Block system
   - Adapt to React (already using React)

### ❌ Not Directly Possible: Run NocoBase Plugins

**Why not:**
- Different frameworks (Koa vs Fastify)
- Different database APIs (Sequelize vs TypeORM)
- Different application structures
- Different plugin APIs

## Recommendation

**For now: Port, don't adapt.**

1. ✅ **Use NocoBase as inspiration** - Study their plugin architecture
2. ✅ **Port concepts, not code** - Adapt ideas to Fastify/Activepieces
3. ✅ **Build Activepieces-native plugins** - Better integration
4. ⏳ **Consider adapter later** - If there's strong demand for specific NocoBase plugins

## Example: Porting Workflow Plugin Concept

Instead of trying to run NocoBase's workflow plugin:

```typescript
// Port the workflow concept to Activepieces
export class WorkflowPlugin extends ActivepiecesPlugin {
  metadata = {
    name: 'workflow',
    version: '1.0.0',
    description: 'Workflow automation (inspired by NocoBase)',
  }
  
  async load() {
    // Port workflow concepts:
    // - Triggers
    // - Instructions
    // - Processors
    // But implement using Activepieces/Fastify APIs
  }
}
```

## Future: Adapter Layer (If Needed)

If there's strong demand, we could build an adapter layer:

**Phase 1: Basic Adapter**
- Minimal NocoBase Application wrapper
- Route translation (Koa → Fastify)
- Database translation (Sequelize → TypeORM)

**Phase 2: Full Compatibility**
- Full NocoBase API compatibility
- Plugin manager translation
- Resource manager translation

**Estimated Effort:** 4-6 weeks for basic adapter, 8-12 weeks for full compatibility

## Conclusion

**Current Answer:** ❌ Cannot load NocoBase plugins directly

**Best Approach:** ✅ Port NocoBase plugin concepts to Activepieces

**Future Option:** ⏳ Build adapter layer if there's demand

The plugin system we've built is **inspired by NocoBase** but **designed for Activepieces**. This gives us the best of both worlds: NocoBase's excellent plugin architecture adapted for Fastify and Activepieces' specific needs.

