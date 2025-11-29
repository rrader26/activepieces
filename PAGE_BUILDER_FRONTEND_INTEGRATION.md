# Page Builder Frontend Integration

## ✅ Completed

### Frontend API Integration - Complete

**Status**: Ready for Use

#### Components Created

1. **Pages API Client** (`lib/pages-api.ts`)
   - Full TypeScript API client for all page operations
   - Methods: listPages, getPage, createPage, updatePage, deletePage, publishPage, unpublishPage, getPublishedPages
   - Type-safe request/response interfaces

2. **React Query Hooks** (`lib/pages-hooks.ts`)
   - `usePages()` - List all pages
   - `usePage(id)` - Get page by ID
   - `usePublishedPages()` - Get published pages
   - `useCreatePage()` - Create new page
   - `useUpdatePage()` - Update page
   - `useDeletePage()` - Delete page
   - `usePublishPage()` - Publish page
   - `useUnpublishPage()` - Unpublish page
   - Automatic cache invalidation
   - Query key management

3. **Page Renderer** (`components/page-renderer.tsx`)
   - Renders pages from stored definitions
   - Displays page header (title, description)
   - Renders all blocks in order
   - Read-only mode support
   - Used for preview and published page display

4. **Updated PageBuilderEditor** (`editor/page-builder-editor.tsx`)
   - Added `pageId` prop for editing existing pages
   - Added `autoSave` prop for automatic saving
   - Integrated with `useUpdatePage` hook
   - Auto-save functionality with configurable delay
   - Toast notifications for save status

## 🎯 Features

- ✅ Full CRUD operations via API
- ✅ React Query integration with caching
- ✅ Auto-save functionality
- ✅ Page rendering from stored definitions
- ✅ Publish/unpublish support
- ✅ Type-safe API client
- ✅ Error handling with toast notifications

## 📁 File Structure

```
packages/react-ui/src/features/page-builder/
├── lib/
│   ├── pages-api.ts          # API client
│   ├── pages-hooks.ts        # React Query hooks
│   └── index.ts              # Exports
├── components/
│   └── page-renderer.tsx     # Page renderer component
├── editor/                   # Editor components (existing)
└── blocks/                   # Block system (existing)
```

## 🚀 Usage Examples

### Using the API Client

```typescript
import { pagesApi } from '@/features/page-builder/lib'

// List pages
const { pages, total } = await pagesApi.listPages()

// Get page
const page = await pagesApi.getPage('page-id')

// Create page
const newPage = await pagesApi.createPage({
    title: 'My Page',
    blocks: [],
})

// Update page
await pagesApi.updatePage('page-id', {
    blocks: [...],
    version: 2,
})
```

### Using React Query Hooks

```tsx
import { usePages, usePage, useCreatePage } from '@/features/page-builder/lib'

function PagesList() {
    const { data, isLoading } = usePages()
    const createPage = useCreatePage()
    
    if (isLoading) return <div>Loading...</div>
    
    return (
        <div>
            {data?.pages.map(page => (
                <div key={page.id}>{page.title}</div>
            ))}
            <button onClick={() => createPage.mutate({
                title: 'New Page',
                blocks: [],
            })}>
                Create Page
            </button>
        </div>
    )
}
```

### Using Page Renderer

```tsx
import { PageRenderer } from '@/features/page-builder/components/page-renderer'
import { usePage } from '@/features/page-builder/lib'

function PublishedPage({ pageId }: { pageId: string }) {
    const { data: page } = usePage(pageId)
    
    if (!page) return <div>Loading...</div>
    
    return <PageRenderer page={page} readonly />
}
```

### Using PageBuilderEditor with Auto-Save

```tsx
import { PageBuilderEditor } from '@/features/page-builder/editor'
import { usePage } from '@/features/page-builder/lib'

function EditPage({ pageId }: { pageId: string }) {
    const { data: page } = usePage(pageId)
    
    if (!page) return <div>Loading...</div>
    
    return (
        <PageBuilderEditor
            page={page}
            pageId={pageId}
            autoSave={true}
            autoSaveDelay={2000}
            onPageChange={(updatedPage) => {
                // Handle page changes
            }}
        />
    )
}
```

## 🔄 Data Flow

```
User Action → PageBuilderEditor → handlePageChange → 
React Query Hook → API Client → Backend API → Database
```

## ✅ Next Steps

1. **Page List UI** - Create a page management interface
2. **Page Preview** - Add preview mode before publishing
3. **Page Templates** - Pre-built page templates
4. **Version History** - View and restore previous versions
5. **Page Permissions** - Access control for pages

## 🎉 Ready for Integration!

The frontend is fully integrated with the backend API. Pages can now be:
- Created and saved
- Loaded and edited
- Published and unpublished
- Rendered for display
- Managed with React Query caching

All operations are type-safe and include proper error handling.

