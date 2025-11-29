# Details Page Linking Guide

## Overview

The "Link to Details Page" feature allows you to make table rows clickable, navigating to a details page that displays a single record from your collection.

## How It Works

### Current Implementation

1. **In the Table Block:**
   - When you set a `detailsPageId` in the table block properties
   - Clicking a table row navigates to: `/pages/{detailsPageId}/view?id={recordId}`
   - The record ID is passed as a URL query parameter

2. **On the Details Page:**
   - The page should contain a `DetailsBlock` that reads the `id` query parameter
   - The DetailsBlock fetches and displays the record data

### Workflow

```
Table Block (List View)
    ↓ (User clicks row)
    ↓ Navigate to: /pages/{pageId}/view?id={recordId}
    ↓
Details Page
    ↓ (PageRenderer reads query param)
    ↓
DetailsBlock
    ↓ (Fetches record by ID)
    ↓
Display Record Data
```

## Setting It Up

### Step 1: Create a Details Page

1. Go to **Pages** → **Create New Page**
2. Add a **Details Block** to the page
3. Configure the Details Block:
   - Select the same collection as your table
   - The block will automatically read the `id` from the URL

### Step 2: Link the Table to the Details Page

1. Select your **Table Block**
2. In the properties panel, find **"Link to Details Page"**
3. Enter the **Page ID** of your details page
   - You can find the page ID in the URL when editing: `/pages/{pageId}/edit`
   - Or in the pages list

### Step 3: Test the Link

1. Click any row in your table
2. You should navigate to the details page
3. The details page should display the selected record

## Technical Details

### URL Structure
```
/pages/{pageId}/view?id={recordId}
```

- `{pageId}`: The ID of the details page
- `{recordId}`: The ID of the record to display (from the table row)

### Query Parameter Reading

The page renderer reads the `id` query parameter and passes it to blocks that need it. The DetailsBlock uses this ID to fetch the specific record.

## Future Enhancements

1. **Page Selector Dropdown**: Instead of manually entering a page ID, select from a dropdown of available pages
2. **Automatic Details Block**: Automatically create a details page when linking
3. **Custom URL Patterns**: Support custom URL patterns for SEO-friendly URLs
4. **Breadcrumbs**: Add breadcrumbs showing the navigation path

