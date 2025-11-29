# Collections vs Tables in Activepieces

## Overview

Activepieces has **two different data storage systems** that serve different purposes:

1. **Tables** - The original, production-ready system (built-in feature)
2. **Collections** - The new Data Model Abstraction Layer (from NocoBase integration)

---

## 📊 Tables (Original System)

### Purpose
Tables are Activepieces' **built-in database feature** designed for storing structured data that can be used in workflows and automation.

### Architecture

**Database Structure:**
- `table` - Stores table metadata (name, projectId, status, trigger)
- `field` - Stores field definitions (name, type, tableId, externalId, data)
- `record` - Stores record metadata (id, tableId, created, updated)
- `cell` - Stores actual data values (recordId, fieldId, value)

**Key Characteristics:**
- ✅ **Normalized EAV (Entity-Attribute-Value) Model**
  - Data stored in separate `cell` table
  - One row per field value
  - Flexible schema (can add fields without migration)
  
- ✅ **Project-Scoped**
  - Each table belongs to a project
  - Tables are isolated per project
  - Project-level permissions

- ✅ **Workflow Integration**
  - Tables Piece available in workflow builder
  - Actions: Create, Update, Delete, Get, Find records
  - Triggers: New Record, Updated Record, Deleted Record
  - Can be used in automation flows

- ✅ **Webhooks**
  - Table webhooks for external integrations
  - Real-time notifications

- ✅ **Field Types**
  - `TEXT` - Text values
  - `NUMBER` - Numeric values
  - `DATE` - Date values
  - `STATIC_DROPDOWN` - Dropdown with predefined options

- ✅ **Production Features**
  - Permission system (READ_TABLE, WRITE_TABLE)
  - Feature flags (tablesEnabled)
  - Git sync support
  - Export/import capabilities
  - Bulk operations

### Storage Model
```
Table
  ├── Fields (metadata)
  └── Records
       └── Cells (actual data - one per field)
```

**Example:**
```
Table: "Customers"
Fields: [name, email, age]
Record 1:
  - Cell: (recordId=1, fieldId=name, value="John")
  - Cell: (recordId=1, fieldId=email, value="john@example.com")
  - Cell: (recordId=1, fieldId=age, value="30")
```

### Use Cases
- ✅ Storing data for workflows
- ✅ Building custom databases within Activepieces
- ✅ Integrating with external systems via webhooks
- ✅ Creating data-driven automations
- ✅ Project-specific data storage

---

## 🗂️ Collections (New Data Model Layer)

### Purpose
Collections are a **dynamic schema management system** inspired by NocoBase, designed for flexible data modeling and rapid development.

### Architecture

**Database Structure:**
- `collection_definition` - Stores collection metadata (name, label, description, options)
- `field_definition` - Stores field definitions (name, type, options, collectionId)
- Dynamic tables - One table per collection (created on-demand)

**Key Characteristics:**
- ✅ **Dynamic Table Creation**
  - Each collection gets its own database table
  - Tables created automatically on first use
  - No migrations needed for new collections
  
- ✅ **Traditional Relational Model**
  - Data stored in columns (not EAV)
  - One row per record
  - Standard SQL queries

- ✅ **Rich Field Types**
  - `string` - Short text
  - `text` - Long text
  - `number` - Numeric
  - `integer` - Integer
  - `boolean` - Boolean
  - `date` - Date
  - `datetime` - Date and time
  - `json` - JSON data
  - `array` - Array values

- ✅ **Schema Management**
  - Add fields dynamically (extend collections)
  - Field validation
  - Required fields
  - Field labels and descriptions

- ✅ **Repository Pattern**
  - Clean API for CRUD operations
  - Type-safe queries
  - Filtering, sorting, pagination

- ✅ **Plugin-Based**
  - Integrated as a plugin
  - REST API endpoints
  - Can be extended via plugins

### Storage Model
```
Collection Definition
  ├── Field Definitions (metadata)
  └── Dynamic Table (one per collection)
       └── Records (rows with columns)
```

**Example:**
```
Collection: "customers"
Fields: [name, email, age]
Table: "customers" (dynamically created)
  Columns: id, name, email, age, created, updated
Record 1: {id: 1, name: "John", email: "john@example.com", age: 30}
```

### Use Cases
- ✅ Rapid prototyping
- ✅ Dynamic schema management
- ✅ Building custom data models
- ✅ Schema-driven development
- ✅ Extensible data layer for plugins

---

## 🔄 Key Differences

| Feature | Tables | Collections |
|---------|--------|-------------|
| **Storage Model** | EAV (Entity-Attribute-Value) | Traditional relational (columns) |
| **Data Location** | `cell` table (normalized) | Collection-specific tables |
| **Schema Changes** | Add fields without migration | Add fields dynamically (no migration) |
| **Field Types** | 4 types (TEXT, NUMBER, DATE, STATIC_DROPDOWN) | 9+ types (string, text, number, boolean, date, datetime, json, array, etc.) |
| **Workflow Integration** | ✅ Full (Actions + Triggers) | ❌ Not yet (API only) |
| **Webhooks** | ✅ Yes | ❌ Not yet |
| **Permissions** | ✅ Full permission system | ⚠️ Basic (all authenticated users) |
| **Project Scope** | ✅ Per-project | ⚠️ Global (not project-scoped yet) |
| **Query Performance** | Slower (joins across tables) | Faster (direct table access) |
| **Flexibility** | High (EAV allows any structure) | Medium (requires schema definition) |
| **Type Safety** | Medium | High (strong typing) |
| **Use Case** | Production workflows | Development & prototyping |

---

## 🎯 When to Use Which?

### Use **Tables** when:
- ✅ You need workflow integration (actions/triggers)
- ✅ You need webhooks
- ✅ You need project-scoped data
- ✅ You need permission control
- ✅ You're building production automations
- ✅ You need Git sync
- ✅ You need export/import

### Use **Collections** when:
- ✅ You need rapid schema changes
- ✅ You need more field types
- ✅ You're building custom data models
- ✅ You need better query performance
- ✅ You're prototyping
- ✅ You need schema-driven development
- ✅ You're building plugins that need data storage

---

## 🔮 Future Integration

The Collections system could potentially:
- Add workflow integration (like Tables)
- Add project scoping
- Add permission system
- Add webhooks
- Add triggers for workflow automation

This would make Collections a more powerful alternative to Tables, while maintaining the flexibility of dynamic schemas.

---

## 📝 Summary

**Tables** = Production-ready, workflow-integrated, project-scoped data storage with EAV model

**Collections** = Flexible, schema-driven, dynamic data modeling with traditional relational model

Both systems serve different needs:
- **Tables** for production workflows and automation
- **Collections** for rapid development and dynamic data modeling

They can coexist and serve complementary purposes in Activepieces!

