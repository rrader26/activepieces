# Page Storage Backend Implementation

## ✅ Completed

### Page Storage Backend - Database & API

**Status**: Complete and Ready

#### Components Created

1. **PageDefinitionEntity** (`page-builder/entities/page-definition.entity.ts`)
   - TypeORM EntitySchema for storing page definitions
   - Fields: id, title, description, platformId, projectId, blocks, metadata, version, published, publishedAt
   - Indexes for efficient querying by platform, project, and published status
   - Supports both PostgreSQL and SQLite

2. **Database Migration** (`database/migration/common/1766000000000-AddPageDefinitionTable.ts`)
   - Creates `page_definition` table
   - Handles both PostgreSQL and SQLite
   - Includes all necessary indexes
   - Registered in both postgres and sqlite connection files

3. **PageManagerPlugin** (`page-builder/page-manager-plugin.ts`)
   - REST API endpoints for page management
   - Fully integrated with Activepieces authentication
   - Platform-scoped (tenant isolation)
   - Optional project-scoping

## 🎯 API Endpoints

### List Pages
```
GET /v1/pages
```
Returns all pages for the current platform (optionally filtered by project).

**Response:**
```json
{
  "pages": [
    {
      "id": "page_123",
      "title": "My Page",
      "description": "Page description",
      "version": 1,
      "published": false,
      "publishedAt": null,
      "createdAt": "2025-01-01T00:00:00Z",
      "updatedAt": "2025-01-01T00:00:00Z"
    }
  ],
  "total": 1
}
```

### Get Page
```
GET /v1/pages/:id
```
Returns full page definition including blocks.

**Response:**
```json
{
  "id": "page_123",
  "title": "My Page",
  "description": "Page description",
  "blocks": [...],
  "metadata": {},
  "version": 1,
  "published": false,
  "publishedAt": null,
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z"
}
```

### Create Page
```
POST /v1/pages
```
Creates a new page.

**Request Body:**
```json
{
  "title": "My New Page",
  "description": "Optional description",
  "blocks": [],
  "metadata": {},
  "projectId": "optional_project_id"
}
```

### Update Page
```
PATCH /v1/pages/:id
```
Updates an existing page.

**Request Body:**
```json
{
  "title": "Updated Title",
  "blocks": [...],
  "version": 2
}
```

### Publish Page
```
POST /v1/pages/:id/publish
```
Marks a page as published and sets publishedAt timestamp.

### Unpublish Page
```
POST /v1/pages/:id/unpublish
```
Marks a page as unpublished.

### Delete Page
```
DELETE /v1/pages/:id
```
Deletes a page.

### Get Published Pages
```
GET /v1/pages/published
```
Returns all published pages (for public rendering).

## 🔒 Security Features

- **Platform Scoping**: All pages are scoped to the requesting platform
- **Project Scoping**: Optional project-level isolation
- **Authentication**: Uses Activepieces authentication middleware
- **Authorization**: Only platform members can access pages

## 📊 Database Schema

```sql
CREATE TABLE "page_definition" (
    "id" varchar(21) PRIMARY KEY,
    "created" timestamp NOT NULL,
    "updated" timestamp NOT NULL,
    "title" varchar NOT NULL,
    "description" varchar,
    "platformId" varchar(21) NOT NULL,
    "projectId" varchar(21),
    "blocks" jsonb NOT NULL DEFAULT '[]',
    "metadata" jsonb,
    "version" integer DEFAULT 1,
    "published" boolean NOT NULL DEFAULT false,
    "publishedAt" timestamp
);

-- Indexes
CREATE INDEX "idx_page_definition_platform" ON "page_definition" ("platformId");
CREATE INDEX "idx_page_definition_project" ON "page_definition" ("projectId");
CREATE INDEX "idx_page_definition_platform_title" ON "page_definition" ("platformId", "title");
CREATE INDEX "idx_page_definition_published" ON "page_definition" ("published");
```

## 🚀 Integration

The PageManagerPlugin is automatically loaded when the plugin system is initialized. It's registered in `plugin-module.ts` alongside the CollectionManagerPlugin.

## 📁 File Structure

```
packages/server/api/src/app/page-builder/
├── entities/
│   └── page-definition.entity.ts    # Database entity
├── page-manager-plugin.ts            # REST API plugin
└── index.ts                          # Exports
```

## ✅ Next Steps

1. **Frontend Integration**: Connect the PageBuilderEditor to the API
2. **Page Rendering**: Create a component to render pages from stored definitions
3. **Preview Mode**: Add preview functionality before publishing
4. **Version Control**: Implement version history and rollback

## 🎉 Ready for Use!

The page storage backend is complete and ready to be used by the frontend. Pages can now be:
- Created and saved
- Updated and versioned
- Published and unpublished
- Deleted
- Queried by platform/project

All operations are secure and platform-scoped.

