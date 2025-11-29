# Data Model Abstraction Layer

A dynamic collection and field management system inspired by NocoBase, adapted for Activepieces and TypeORM.

## Overview

The Data Model Abstraction Layer allows you to:
- Create collections (tables) dynamically without migrations
- Define fields with types and validation
- Manage data through a repository pattern
- Extend existing collections with new fields

## Quick Start

### 1. Enable the Plugin

The Collection Manager Plugin is automatically loaded. You can access it via:

```typescript
import { collectionManager } from '../plugins/collection-manager-plugin'
```

### 2. Create a Collection

```typescript
const collection = collectionManager.defineCollection({
    name: 'custom-metadata',
    label: 'Custom Metadata',
    description: 'Custom metadata for flows',
    fields: [
        {
            name: 'flowId',
            type: 'string',
            label: 'Flow ID',
            required: true,
        },
        {
            name: 'tags',
            type: 'array',
            label: 'Tags',
            elementType: 'string',
        },
        {
            name: 'customData',
            type: 'json',
            label: 'Custom Data',
        },
    ],
})
```

### 3. Use the Repository

```typescript
const repository = collectionManager.getRepository('custom-metadata')

// Create a record
const record = await repository.create({
    flowId: 'flow_123',
    tags: ['important', 'automation'],
    customData: { priority: 'high' },
})

// Find records
const records = await repository.find({
    where: { flowId: 'flow_123' },
})

// Update a record
await repository.update(
    { id: record.id },
    { tags: ['important', 'automation', 'updated'] }
)

// Delete a record
await repository.destroy({ id: record.id })
```

## Field Types

Supported field types:

- `string` - Text field
- `text` - Long text field
- `number` - Numeric field
- `integer` - Integer field
- `float` - Floating point number
- `boolean` - Boolean field
- `date` - Date field
- `datetime` - Date and time field
- `json` - JSON object
- `jsonb` - JSONB (PostgreSQL)
- `array` - Array field (with elementType)
- `relation` - Relation to another collection
- `belongsTo` - Belongs to relation
- `hasMany` - Has many relation
- `belongsToMany` - Many-to-many relation
- `hasOne` - Has one relation

## REST API

### Collections

- `GET /v1/collections` - List all collections
- `GET /v1/collections/:name` - Get collection details
- `POST /v1/collections` - Create a collection
- `PATCH /v1/collections/:name` - Update a collection
- `DELETE /v1/collections/:name` - Delete a collection

### Records

- `GET /v1/collections/:name/records` - List records
- `POST /v1/collections/:name/records` - Create a record
- `GET /v1/collections/:name/records/:id` - Get a record
- `PATCH /v1/collections/:name/records/:id` - Update a record
- `DELETE /v1/collections/:name/records/:id` - Delete a record

## Example: Create Collection via API

```bash
curl -X POST http://localhost:3000/v1/collections \
  -H "Content-Type: application/json" \
  -d '{
    "name": "flow-metadata",
    "label": "Flow Metadata",
    "fields": [
      {
        "name": "flowId",
        "type": "string",
        "required": true
      },
      {
        "name": "tags",
        "type": "array",
        "elementType": "string"
      }
    ]
  }'
```

## Example: Create Record via API

```bash
curl -X POST http://localhost:3000/v1/collections/flow-metadata/records \
  -H "Content-Type: application/json" \
  -d '{
    "flowId": "flow_123",
    "tags": ["important", "automation"]
  }'
```

## Field Validation

Fields support validation:

```typescript
{
    name: 'email',
    type: 'string',
    validation: {
        pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
        message: 'Invalid email format',
    },
}
```

## Current Limitations

1. **In-Memory Storage**: Currently uses in-memory storage. Future: Integrate with TypeORM for persistent storage.

2. **Relations**: Relation fields are defined but not fully implemented. Future: Add relation handling.

3. **Database Sync**: `sync()` method is a placeholder. Future: Implement dynamic entity creation and migrations.

## Future Enhancements

- [ ] Persistent storage via TypeORM
- [ ] Dynamic entity creation
- [ ] Migration system
- [ ] Full relation support
- [ ] Query builder
- [ ] Transactions
- [ ] Soft deletes
- [ ] Field indexing

## Architecture

```
CollectionManager
    ├── Collections (Map<string, ICollection>)
    │   ├── Fields (Map<string, IField>)
    │   └── Repository (IRepository)
    └── Repositories (Map<string, RepositoryClass>)
```

## Integration with Activepieces

The Collection Manager Plugin integrates seamlessly:
- Loaded automatically with plugin system
- Accessible via `app.collectionManager`
- REST API endpoints available
- Can be used by other plugins

## See Also

- [Plugin System Documentation](../plugins/README.md)
- [NocoBase Implementation Plan](../../../../NOCOBASE_IMPLEMENTATION_PLAN.md)

