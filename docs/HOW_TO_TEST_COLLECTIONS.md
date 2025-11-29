# How to Test Collections in the Frontend

## 🎯 Quick Start

### Option 1: Use the Test Page (Easiest)

1. **Start the application**
   ```bash
   npm run start:api
   npm run start:gui
   ```

2. **Navigate to the test page**
   ```
   http://localhost:4200/collections-test
   ```

3. **Test the features**:
   - Create collections
   - View collections
   - Create records
   - View records
   - Delete collections and records

### Option 2: Use the API Directly

#### Create a Collection
```typescript
import { collectionsApi } from '@/features/collections/lib/collections-api'

await collectionsApi.createCollection({
    name: 'my-collection',
    label: 'My Collection',
    fields: [
        { name: 'title', type: 'string', required: true },
        { name: 'description', type: 'text' },
    ],
})
```

#### Create a Record
```typescript
await collectionsApi.createRecord('my-collection', {
    title: 'Test Record',
    description: 'This is a test',
})
```

#### Query Records
```typescript
const { records } = await collectionsApi.listRecords('my-collection', {
    limit: 10,
    where: { title: 'Test Record' },
})
```

### Option 3: Use React Hooks

```tsx
import { useCollections, useCollectionRecords, useCreateRecord } from '@/features/collections/lib/collections-hooks'

function MyComponent() {
    const { data: collections } = useCollections()
    const { data: records } = useCollectionRecords('my-collection')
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

## 📋 Available API Methods

### Collections API (`collectionsApi`)

- `listCollections()` - List all collections
- `getCollection(name)` - Get collection details
- `createCollection(data)` - Create a collection
- `updateCollection(name, data)` - Update a collection
- `deleteCollection(name)` - Delete a collection

### Records API

- `listRecords(collectionName, options?)` - List records
- `getRecord(collectionName, recordId)` - Get a record
- `createRecord(collectionName, data)` - Create a record
- `updateRecord(collectionName, recordId, data)` - Update a record
- `deleteRecord(collectionName, recordId)` - Delete a record

## 🎣 Available React Hooks

### Collection Hooks

- `useCollections()` - List all collections
- `useCollection(name)` - Get a collection
- `useCreateCollection()` - Create a collection
- `useUpdateCollection()` - Update a collection
- `useDeleteCollection()` - Delete a collection

### Record Hooks

- `useCollectionRecords(collectionName, options?)` - List records
- `useCollectionRecord(collectionName, recordId)` - Get a record
- `useCreateRecord(collectionName)` - Create a record
- `useUpdateRecord(collectionName)` - Update a record
- `useDeleteRecord(collectionName)` - Delete a record

## 🧪 Example: Complete Test Component

```tsx
import React, { useState } from 'react'
import { useCollections, useCreateCollection } from '@/features/collections/lib/collections-hooks'
import { useCollectionRecords, useCreateRecord } from '@/features/collections/lib/collections-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function CollectionsExample() {
    const [collectionName, setCollectionName] = useState('')
    
    const { data: collections } = useCollections()
    const createCollection = useCreateCollection()
    const { data: records } = useCollectionRecords(collectionName)
    const createRecord = useCreateRecord(collectionName)

    return (
        <div className="p-6 space-y-4">
            <h1 className="text-2xl font-bold">Collections Test</h1>
            
            {/* Create Collection */}
            <div>
                <h2>Create Collection</h2>
                <form onSubmit={async (e) => {
                    e.preventDefault()
                    await createCollection.mutateAsync({
                        name: 'test-collection',
                        fields: [
                            { name: 'title', type: 'string', required: true },
                        ],
                    })
                }}>
                    <Button type="submit">Create</Button>
                </form>
            </div>

            {/* List Collections */}
            <div>
                <h2>Collections</h2>
                {collections?.collections.map(c => (
                    <div key={c.name} onClick={() => setCollectionName(c.name)}>
                        {c.name}
                    </div>
                ))}
            </div>

            {/* Create Record */}
            {collectionName && (
                <div>
                    <h2>Create Record in {collectionName}</h2>
                    <form onSubmit={async (e) => {
                        e.preventDefault()
                        const formData = new FormData(e.currentTarget)
                        await createRecord.mutateAsync({
                            title: formData.get('title') as string,
                        })
                    }}>
                        <Input name="title" placeholder="Title" />
                        <Button type="submit">Create Record</Button>
                    </form>
                </div>
            )}

            {/* List Records */}
            {collectionName && (
                <div>
                    <h2>Records in {collectionName}</h2>
                    {records?.records.map(r => (
                        <div key={r.id}>{r.title}</div>
                    ))}
                </div>
            )}
        </div>
    )
}
```

## 🔗 API Endpoints

All endpoints are available at `/api/v1/collections`:

- `GET /v1/collections` - List collections
- `GET /v1/collections/:name` - Get collection
- `POST /v1/collections` - Create collection
- `PATCH /v1/collections/:name` - Update collection
- `DELETE /v1/collections/:name` - Delete collection
- `GET /v1/collections/:name/records` - List records
- `POST /v1/collections/:name/records` - Create record
- `GET /v1/collections/:name/records/:id` - Get record
- `PATCH /v1/collections/:name/records/:id` - Update record
- `DELETE /v1/collections/:name/records/:id` - Delete record

## 🚀 Quick Test Steps

1. **Open the test page**: `http://localhost:4200/collections-test`

2. **Create a collection**:
   - Click "Create Collection"
   - Enter name: `test-collection`
   - Click "Create"

3. **Select the collection**:
   - Click on the collection in the left panel

4. **Create a record**:
   - Click "Add Record"
   - Enter title: `Test Record`
   - Enter description: `This is a test`
   - Click "Create"

5. **View the record**:
   - The record should appear in the table on the right

6. **Test deletion**:
   - Click the trash icon to delete records
   - Click the trash icon on a collection to delete it

## 📝 Notes

- All data is persisted to the database
- Collections and records survive server restarts
- The test page uses React Query for caching and state management
- All operations are authenticated (uses your current session)

## 🎉 Success!

You can now test collections and data from the frontend! The test page provides a complete UI for:
- Creating and managing collections
- Creating and managing records
- Viewing data in tables
- Testing all CRUD operations

