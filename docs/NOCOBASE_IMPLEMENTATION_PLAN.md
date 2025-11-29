# NocoBase Integration Implementation Plan

## Overview

This document outlines the implementation plan for integrating three key NocoBase features into Activepieces:
1. **Data Model Abstraction Layer** - For better data management
2. **Visual Page Builder** - For custom dashboards and UIs
3. **Plugin System** - For extensibility

## Why These Three Work Together

```
┌─────────────────────────────────────────────────────────┐
│                    Plugin System                         │
│  (Enables Data Models & Page Builder as plugins)        │
└─────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │                                     │
┌───────▼────────┐              ┌────────────▼──────────┐
│ Data Model     │              │ Visual Page Builder   │
│ Abstraction    │◄─────────────┤ (Uses Data Models)    │
│                │              │                       │
│ - Collections  │              │ - Schema Components   │
│ - Fields       │              │ - Block System        │
│ - Relations    │              │ - WYSIWYG Editor      │
└────────────────┘              └───────────────────────┘
```

## 1. Plugin System Architecture

### How Plugins Work in Activepieces

**Current State**: Activepieces uses module-based registration:
```typescript
// Current approach
await app.register(flowModule)
await app.register(authenticationModule)
```

**With Plugin System**: Dynamic, installable plugins:
```typescript
// New approach
await pluginManager.loadPlugin('flow-management')
await pluginManager.loadPlugin('custom-dashboard')
await pluginManager.installPlugin('npm:my-custom-plugin')
```

### Integration Strategy

**Option A: Hybrid Approach (Recommended)**
- Keep existing modules as "core plugins"
- Add plugin manager for third-party/extensible plugins
- Gradual migration path

**Option B: Full Plugin System**
- Convert all modules to plugins
- More work upfront, but cleaner long-term

### Implementation Plan

#### Phase 1.1: Plugin Manager Core (Week 1-2)

```typescript
// packages/server/api/src/app/plugins/plugin-manager.ts
export class ActivepiecesPluginManager {
  private plugins: Map<string, Plugin> = new Map()
  private fastifyApp: FastifyInstance
  
  async loadPlugin(plugin: Plugin | string, options?: any) {
    // Load and register plugin with Fastify
  }
  
  async installPlugin(packageName: string) {
    // Install from npm or local path
  }
  
  async uninstallPlugin(pluginName: string) {
    // Remove plugin
  }
}
```

#### Phase 1.2: Plugin Adapter (Week 2-3)

```typescript
// packages/server/api/src/app/plugins/fastify-plugin-adapter.ts
export class FastifyPluginAdapter {
  // Convert NocoBase plugin lifecycle to Fastify
  // - afterAdd → Fastify register
  // - beforeLoad → Fastify hooks
  // - load → Fastify routes/controllers
}
```

#### Phase 1.3: Plugin Registry (Week 3-4)

- Plugin discovery
- Dependency management
- Version control
- Hot reloading (dev mode)

## 2. Data Model Abstraction Layer

### Benefits for Activepieces

1. **Dynamic Schema**: Create custom fields for flows without migrations
2. **Better Data Management**: Collections for flow metadata, custom data
3. **Relations**: Link flows to custom entities
4. **External Data Sources**: Connect to external databases/APIs

### Implementation Plan

#### Phase 2.1: Collection System (Week 1-3)

```typescript
// packages/server/api/src/app/data-models/collection-manager.ts
export class CollectionManager {
  // Port NocoBase's collection system
  // - Collection definition
  // - Field types
  // - Repository pattern
}
```

**Key Features to Port**:
- Collection definitions (tables/collections)
- Field types (string, number, relation, etc.)
- Repository pattern for data access
- Migration system

#### Phase 2.2: Field System (Week 3-4)

```typescript
// packages/server/api/src/app/data-models/fields/
export class FieldManager {
  // Field types: string, number, date, relation, etc.
  // Field validation
  // Field UI components
}
```

#### Phase 2.3: Integration with Flows (Week 4-5)

```typescript
// Extend Flow entity with custom fields
flowCollection.addField('customMetadata', {
  type: 'json',
  label: 'Custom Metadata'
})
```

## 3. Visual Page Builder

### Benefits for Activepieces

1. **Custom Dashboards**: Build flow analytics dashboards
2. **Custom Forms**: Create data entry forms for flows
3. **Admin UI**: Custom admin interfaces
4. **User Portals**: Build user-facing interfaces

### Implementation Plan

#### Phase 3.1: Schema Component System (Week 1-2)

```typescript
// packages/react-ui/src/features/page-builder/schema-component/
export class SchemaComponent {
  // Port NocoBase's schema-driven component system
  // Components defined by JSON schema
}
```

**Key Components**:
- Form components
- Table/List components
- Chart components
- Layout components

#### Phase 3.2: Block System (Week 2-3)

```typescript
// packages/react-ui/src/features/page-builder/blocks/
export class BlockManager {
  // Drag-and-drop block system
  // Block templates
  // Block settings
}
```

#### Phase 3.3: Page Builder UI (Week 3-4)

```typescript
// packages/react-ui/src/features/page-builder/editor/
export class PageBuilder {
  // WYSIWYG editor
  // Canvas for arranging blocks
  // Settings panel
}
```

## Implementation Order

### Recommended Sequence

1. **Start with Data Model Layer** (Foundation)
   - Provides base for everything else
   - Can be used immediately for custom flow data
   - Lower risk, high value

2. **Add Plugin System** (Enables extensibility)
   - Makes data models installable as plugins
   - Enables third-party extensions
   - Medium complexity

3. **Build Visual Page Builder** (User-facing)
   - Uses data models for data sources
   - Can be packaged as a plugin
   - Highest user impact

### Alternative: Parallel Development

- **Team 1**: Data Model Layer
- **Team 2**: Plugin System (can work independently)
- **Team 3**: Visual Page Builder (depends on Data Model)

## Technical Architecture

### Plugin System Integration

```typescript
// packages/server/api/src/app/plugins/activepieces-plugin.ts
export abstract class ActivepiecesPlugin {
  abstract name: string
  abstract version: string
  
  // Lifecycle hooks
  async afterAdd(app: FastifyInstance) {}
  async beforeLoad(app: FastifyInstance) {}
  async load(app: FastifyInstance) {}
  
  // Plugin capabilities
  registerRoutes?(app: FastifyInstance): void
  registerCollections?(manager: CollectionManager): void
  registerBlocks?(manager: BlockManager): void
}
```

### Data Model Integration

```typescript
// packages/server/api/src/app/data-models/collections/flow-collection.ts
export class FlowCollection extends Collection {
  name = 'flows'
  fields = [
    { name: 'id', type: 'string' },
    { name: 'name', type: 'string' },
    { name: 'status', type: 'enum' },
    // Custom fields can be added dynamically
  ]
}
```

### Page Builder Integration

```typescript
// packages/react-ui/src/features/page-builder/pages/flow-dashboard.tsx
export const FlowDashboard = () => {
  return (
    <PageBuilder>
      <Block type="flow-list" collection="flows" />
      <Block type="chart" dataSource="flow-runs" />
      <Block type="custom-form" collection="flow-metadata" />
    </PageBuilder>
  )
}
```

## Migration Strategy

### Phase 1: Coexistence (Months 1-2)
- Run both systems side-by-side
- New features use new system
- Existing features unchanged

### Phase 2: Integration (Months 2-3)
- Start migrating modules to plugins
- Add data models for new features
- Build first page builder pages

### Phase 3: Full Adoption (Months 3-4)
- All new development uses new system
- Legacy modules gradually converted
- Plugin ecosystem established

## Proof of Concept

### POC 1: Simple Plugin (1-2 days)
```typescript
// packages/server/api/src/app/plugins/examples/simple-plugin.ts
export class SimplePlugin extends ActivepiecesPlugin {
  name = 'simple-plugin'
  
  async load(app: FastifyInstance) {
    app.get('/api/plugin-test', async () => {
      return { message: 'Plugin works!' }
    })
  }
}
```

### POC 2: Custom Collection (2-3 days)
```typescript
// Create a custom collection for flow metadata
const metadataCollection = collectionManager.create({
  name: 'flow-metadata',
  fields: [
    { name: 'flowId', type: 'relation', target: 'flows' },
    { name: 'customData', type: 'json' }
  ]
})
```

### POC 3: Simple Page Builder (3-5 days)
```typescript
// Build a simple dashboard page
const dashboard = pageBuilder.create({
  blocks: [
    { type: 'flow-list', collection: 'flows' },
    { type: 'stats', metrics: ['total-flows', 'active-runs'] }
  ]
})
```

## Next Steps

1. **Create POC for Data Model Layer** (Recommended first step)
   - Port collection system
   - Create one custom collection
   - Test with existing flows

2. **Design Plugin API**
   - Define plugin interface
   - Create adapter for Fastify
   - Build simple example plugin

3. **Plan Page Builder Architecture**
   - Choose component library (Ant Design?)
   - Design schema format
   - Create first block types

## Questions to Answer

1. **Plugin Scope**: 
   - Only server-side plugins?
   - Client-side plugins too?
   - Full-stack plugins?

2. **Data Model Scope**:
   - Only for custom data?
   - Replace existing entities?
   - Both?

3. **Page Builder Scope**:
   - Admin only?
   - User-facing pages?
   - Both?

## Estimated Timeline

- **Data Model Layer**: 4-6 weeks
- **Plugin System**: 3-4 weeks  
- **Visual Page Builder**: 5-7 weeks
- **Integration & Testing**: 2-3 weeks

**Total**: 14-20 weeks (3.5-5 months) for full implementation

## Success Metrics

- [ ] Can install/load plugins dynamically
- [ ] Can create custom collections without code changes
- [ ] Can build custom dashboards visually
- [ ] Plugin ecosystem has 5+ example plugins
- [ ] Page builder used for 3+ internal pages

