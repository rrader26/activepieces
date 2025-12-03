# Where to Find Baserow Features

## ✅ Phase 1 Features - All Implemented

### Field Types (Available in Collections Management)

**Location**: `/collections` page → Select a collection → Click "Add Field" button

**New Field Types Available**:
1. **Link Row (Relationship)** - Create relationships between collections
   - Select "Link Row (Relationship)" from field type dropdown
   - Choose target collection
   - Select relation type (Many-to-Many or One-to-Many)

2. **Formula (Calculated)** - Calculated fields with formulas
   - Select "Formula (Calculated)" from field type dropdown
   - Enter formula expression (e.g., `CONCAT(firstName, " ", lastName)`)
   - Select result type (text, number, boolean, date)

3. **Created On (Auto)** - Auto-populated timestamp on creation
   - Select "Created On (Auto)" from field type dropdown
   - No configuration needed - automatically set when record is created

4. **Last Modified (Auto)** - Auto-populated timestamp on updates
   - Select "Last Modified (Auto)" from field type dropdown
   - No configuration needed - automatically updated on record changes

5. **Created By (Auto)** - Auto-populated user ID on creation
   - Select "Created By (Auto)" from field type dropdown
   - No configuration needed - automatically set to current user ID

6. **Last Modified By (Auto)** - Auto-populated user ID on updates
   - Select "Last Modified By (Auto)" from field type dropdown
   - No configuration needed - automatically updated to current user ID

### Filtering, Sorting, Search, Export (Available in Records View)

**Location**: `/collections` page → Select a collection → Click "Records" tab

**Records Toolbar** (appears above the records table):
1. **Search** - Full-text search box
   - Type in the search box to search across all text fields
   - Searches as you type

2. **Sort** - Sort records by field
   - Click "Sort" button
   - Select field to sort by
   - Choose ascending or descending
   - Click "Apply Sort"

3. **Filter** - Filter records by field values
   - Click "Filter" button
   - Select field to filter
   - Choose operator (equals, contains, greater than, etc.)
   - Enter filter value
   - Click "Add Filter"

4. **Export** - Download records as CSV or Excel
   - Click "Export" button
   - Choose "Export as CSV" or "Export as Excel"
   - File downloads automatically

## 📍 Access Points Summary

### Collections Management Page (`/collections`)
- **Field Types**: Add/Edit Field dialogs
- **Records Management**: Records tab with toolbar
- **Filtering/Sorting/Search**: Records Toolbar (above records table)
- **Export**: Records Toolbar → Export button

### Page Builder (Not Blocks)
These features are **NOT** page builder blocks. They are:
- **Field Types**: Available when managing collection fields
- **Filtering/Sorting/Search/Export**: Available in the Collections management UI

### API Access
All features are also available via REST API:
- `GET /v1/collections/:name/records?filter=...&order=...&search=...`
- `GET /v1/collections/:name/export?format=csv|xlsx`

## 🎯 Quick Start Guide

### To Add a Link Row Field:
1. Go to `/collections`
2. Select a collection
3. Click "Add Field"
4. Choose "Link Row (Relationship)"
5. Select target collection
6. Choose relation type
7. Save

### To Use Filtering/Sorting/Search:
1. Go to `/collections`
2. Select a collection
3. Click "Records" tab
4. Use the toolbar above the table:
   - Type in search box for full-text search
   - Click "Sort" to sort by field
   - Click "Filter" to filter records
   - Click "Export" to download data

### To Add a Formula Field:
1. Go to `/collections`
2. Select a collection
3. Click "Add Field"
4. Choose "Formula (Calculated)"
5. Enter formula (e.g., `price * quantity`)
6. Select result type
7. Save

### To Add Auto-Timestamp Fields:
1. Go to `/collections`
2. Select a collection
3. Click "Add Field"
4. Choose "Created On (Auto)" or "Last Modified (Auto)"
5. Save (no configuration needed)

### To Add User Tracking Fields:
1. Go to `/collections`
2. Select a collection
3. Click "Add Field"
4. Choose "Created By (Auto)" or "Last Modified By (Auto)"
5. Save (no configuration needed)

## 🔍 Troubleshooting

**Q: I don't see the Records Toolbar**
- Make sure you've selected a collection
- Make sure you're on the "Records" tab (not "Fields" tab)
- The toolbar appears above the records table

**Q: I don't see the new field types in the dropdown**
- Make sure you're clicking "Add Field" (not editing an existing field)
- The new types are grouped: Relationship Types, Calculated Types, Auto-Timestamp Types, User Tracking Types

**Q: Filtering/Sorting doesn't work**
- Make sure you have records in the collection
- Check browser console for errors
- Try refreshing the page

**Q: Export doesn't work**
- Make sure you have records in the collection
- Check browser console for errors
- The file should download automatically

