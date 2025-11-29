# Data Model Layer - Access Guide

## 🎯 Where to See and Work with the Data Model Layer

### Option 1: Test Page (Easiest - Visual UI)

**Location**: `/collections/test`

**How to Access**:
1. Start the application:
   ```bash
   npm run start:api
   npm run start:gui
   ```

2. Navigate to:
   ```
   http://localhost:4200/collections/test
   ```

**What You Can Do**:
- ✅ View all collections
- ✅ Create new collections
- ✅ View collection details
- ✅ Create records in collections
- ✅ View records in tables
- ✅ Update records
- ✅ Delete collections and records
- ✅ All operations are visual and interactive

**File Location**: `packages/react-ui/src/features/collections/components/collections-test-page.tsx`

---

### Option 2: REST API (Direct Access)

**Base URL**: `http://localhost:3000/api/v1/collections`

**Available Endpoints**:

#### Collections
- `GET /v1/collections` - List all collections
- `GET /v1/collections/:name` - Get collection details
- `POST /v1/collections` - Create a collection
- `PATCH /v1/collections/:name` - Update a collection
- `DELETE /v1/collections/:name` - Delete a collection

#### Records
- `GET /v1/collections/:name/records` - List records
- `POST /v1/collections/:name/records` - Create a record
- `GET /v1/collections/:name/records/:id` - Get a record
- `PATCH /v1/collections/:name/records/:id` - Update a record
- `DELETE /v1/collections/:name/records/:id` - Delete a record

**Example**:
```bash
# Create a collection
curl -X POST http://localhost:3000/api/v1/collections \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "my-collection",
    "fields": [
      {"name": "title", "type": "string", "required": true}
    ]
  }'

# Create a record
curl -X POST http://localhost:3000/api/v1/collections/my-collection/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"title": "Test Record"}'
```

---

### Option 3: React Components (In Your Code)

**Location**: `packages/react-ui/src/features/collections/`

**Files**:
- `lib/collections-api.ts` - API client
- `lib/collections-hooks.ts` - React Query hooks
- `components/collections-test-page.tsx` - Test page component

**Usage Example**:
```tsx
import { useCollections, useCollectionRecords, useCreateRecord } from '@/features/collections/lib/collections-hooks'

function MyComponent() {
    // Get all collections
    const { data: collections, isLoading } = useCollections()
    
    // Get records from a collection
    const { data: records } = useCollectionRecords('my-collection')
    
    // Create a record
    const createRecord = useCreateRecord('my-collection')
    
    const handleCreate = async () => {
        await createRecord.mutateAsync({
            title: 'New Record',
            description: 'Description',
        })
    }
    
    return (
        <div>
            <h2>Collections</h2>
            {collections?.collections.map(c => (
                <div key={c.name}>{c.name}</div>
            ))}
            
            <h2>Records</h2>
            {records?.records.map(r => (
                <div key={r.id}>{r.title}</div>
            ))}
            
            <button onClick={handleCreate}>Create Record</button>
        </div>
    )
}
```

---

### Option 4: Backend Code (Server-Side)

**Location**: `packages/server/api/src/app/data-models/`

**Files**:
- `collection-manager.ts` - Main manager class
- `collection.ts` - Collection implementation
- `repository.ts` - Data access layer
- `types.ts` - Type definitions
- `plugins/collection-manager-plugin.ts` - Plugin integration

**Usage Example**:
```typescript
import { collectionManager } from '../plugins/collection-manager-plugin'

// Create a collection
const collection = await collectionManager.defineCollection({
    name: 'my-collection',
    fields: [
        { name: 'title', type: 'string', required: true },
        { name: 'data', type: 'json' },
    ],
})

// Get repository
const repo = collectionManager.getRepository('my-collection')

// Create a record
const record = await repo!.create({
    title: 'Test',
    data: { key: 'value' },
})

// Query records
const records = await repo!.find({
    where: { title: 'Test' },
})
```

---

## 📍 File Locations

### Frontend (React UI)
```
packages/react-ui/src/features/collections/
├── lib/
│   ├── collections-api.ts          # API client
│   └── collections-hooks.ts         # React Query hooks
└── components/
    └── collections-test-page.tsx    # Test page UI
```

### Backend (API)
```
packages/server/api/src/app/data-models/
├── collection-manager.ts            # Main manager
├── collection.ts                    # Collection class
├── repository.ts                   # Repository pattern
├── types.ts                         # Type definitions
├── entities/                        # Database entities
│   ├── collection-definition.entity.ts
│   └── field-definition.entity.ts
├── dynamic-entity-factory.ts       # Dynamic table creation
└── plugins/
    └── collection-manager-plugin.ts # Plugin integration
```

---

## 🚀 Quick Start Guide

### Step 1: Access the Test Page

1. **Start the servers**:
   ```bash
   # Terminal 1: Start API
   npm run start:api
   
   # Terminal 2: Start GUI
   npm run start:gui
   ```

2. **Open browser**:
   ```
   http://localhost:4200/collections/test
   ```

### Step 2: Create Your First Collection

1. Click **"Create Collection"** button
2. Enter:
   - Name: `my-first-collection`
   - Label: `My First Collection`
   - Description: `Testing the data model layer`
3. Click **"Create"**

### Step 3: Add Records

1. Click on your collection in the left panel
2. Click **"Add Record"** button
3. Fill in the form:
   - Title: `First Record`
   - Description: `This is my first record`
4. Click **"Create"**

### Step 4: View Your Data

- Records appear in the table on the right
- You can see the record ID, title, and description
- Click the trash icon to delete records

---

## 🔧 Integration Examples

### Example 1: Add to Navigation Menu

Add a link to the collections test page in your navigation:

```tsx
<Link to="/collections/test">Collections</Link>
```

### Example 2: Create a Custom Collection Manager Component

```tsx
import { useCollections, useCreateCollection } from '@/features/collections/lib/collections-hooks'

export function CollectionManager() {
    const { data: collections } = useCollections()
    const createCollection = useCreateCollection()
    
    return (
        <div>
            <h1>My Collection Manager</h1>
            {/* Your custom UI */}
        </div>
    )
}
```

### Example 3: Use in Existing Pages

You can use collections anywhere in your app:

```tsx
// In any component
import { useCollectionRecords } from '@/features/collections/lib/collections-hooks'

function MyPage() {
    const { data: records } = useCollectionRecords('my-collection')
    
    return (
        <div>
            {records?.records.map(r => (
                <div key={r.id}>{r.title}</div>
            ))}
        </div>
    )
}
```

---

## 📊 What's Available

### Collections
- ✅ Create collections dynamically
- ✅ Define fields with types
- ✅ Store collection definitions in database
- ✅ Load collections on startup
- ✅ Update and delete collections

### Records
- ✅ Create records in collections
- ✅ Query records with filters
- ✅ Update records
- ✅ Delete records
- ✅ Data persists to database
- ✅ Automatic table creation

### API
- ✅ Full REST API
- ✅ React Query hooks
- ✅ TypeScript types
- ✅ Error handling

---

## 🎯 Next Steps

1. **Test the UI**: Go to `/collections/test` and try creating collections and records
2. **Use in Code**: Import hooks and use them in your components
3. **Integrate**: Add collection features to your existing pages
4. **Extend**: Create custom components that use collections

---

## 📚 Documentation

- **API Documentation**: `packages/server/api/src/app/data-models/README.md`
- **Testing Guide**: `HOW_TO_TEST_COLLECTIONS.md`
- **Implementation Status**: `PERSISTENT_STORAGE_IMPLEMENTATION.md`

---

## 🎉 You're Ready!

The Data Model Layer is fully accessible and ready to use. Start with the test page at `/collections/test` to see it in action!

