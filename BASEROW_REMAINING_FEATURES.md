# Baserow Features - Remaining to Implement

## ✅ Phase 1: COMPLETED (All High Priority Core Features)

1. ✅ **Link Row Field** - Relationships between collections
2. ✅ **Filtering** - Filter records by field values with 20+ operators
3. ✅ **Sorting** - Sort records by one or more fields
4. ✅ **Search** - Full-text search across text fields
5. ✅ **Formula Field** - Calculated fields with 30+ functions
6. ✅ **Export** - CSV and Excel export
7. ✅ **Auto-Timestamps** - Created On and Last Modified fields
8. ✅ **User Tracking** - Created By and Last Modified By fields

---

## 🚧 Phase 2: Enhanced Views (Medium Priority)

### 1. **Form View** - Public Data Entry Forms
**Description**: Create public-facing forms that allow users to submit data to collections without authentication.

**Features Needed**:
- Public form endpoint (no auth required)
- Conditional field visibility (show/hide based on other fields)
- Field validation on submit
- Submit notifications (email/webhook)
- Custom form styling
- Form analytics (submission count, etc.)

**Implementation**:
- Create `FormView` entity to store form configurations
- Public API endpoint for form submission
- Form builder UI in collections page
- Form renderer component for pages

**Priority**: High (enables data collection from external users)

---

### 2. **Gallery View** - Card-Based Visualization
**Description**: Display collection records as cards instead of a table.

**Features Needed**:
- Custom card layouts
- Field selection for card display
- Image preview (if image field exists)
- Card size/spacing customization
- Grid/list toggle
- Card click actions (navigate to detail page)

**Implementation**:
- Create `GalleryView` entity
- Gallery view component
- Card template system
- Integration with existing ListBlock (enhance it)

**Priority**: Medium (nice UX improvement)

---

### 3. **Grouping** - Group Records by Field
**Description**: Group collection records by field values (e.g., group by status, category, etc.).

**Features Needed**:
- Group by single or multiple fields
- Collapsible groups
- Group-level aggregations (count, sum, etc.)
- Nested grouping
- Group sorting

**Implementation**:
- Extend filter/query system to support grouping
- Group rendering in table view
- Group aggregation calculations
- UI for selecting group fields

**Priority**: Medium (useful for data analysis)

---

### 4. **Aggregations** - Sum, Count, Avg, Min, Max
**Description**: Calculate aggregated values for fields in views.

**Features Needed**:
- Field-level aggregations (sum, avg, count, min, max)
- Group-level aggregations (when grouping is enabled)
- Aggregation display in table footer
- Multiple aggregations per field
- Filter-aware aggregations

**Implementation**:
- Extend repository to support aggregations
- Aggregation calculation engine
- UI for selecting aggregation types
- Display aggregated values in views

**Priority**: Medium (important for data analysis)

---

### 5. **Column Management** - Show/Hide, Resize Columns
**Description**: Allow users to customize which columns are visible and their widths.

**Features Needed**:
- Show/hide columns
- Column width resizing
- Column reordering (drag and drop)
- Save column preferences per view
- Column width persistence

**Implementation**:
- Column preferences storage (in view metadata)
- Column management UI
- Resizable column headers
- Column visibility toggle

**Priority**: Medium (improves UX for large tables)

---

## 🔄 Phase 3: Advanced Features (Lower Priority)

### 1. **Webhooks** - Integration Capabilities
**Description**: Trigger webhooks when collection records are created, updated, or deleted.

**Features Needed**:
- Webhook configuration per collection
- Event types (create, update, delete)
- Payload customization
- Retry logic
- Webhook testing
- Webhook history/logs

**Implementation**:
- Webhook entity and service
- Event system integration
- Webhook delivery service
- Webhook management UI

**Priority**: Medium-High (enables integrations)

---

### 2. **Real-time Collaboration** - WebSocket Updates
**Description**: Real-time updates when multiple users are viewing/editing the same collection.

**Features Needed**:
- WebSocket connection management
- Real-time record updates
- Cursor/selection sharing
- Conflict resolution
- Presence indicators

**Implementation**:
- WebSocket server setup
- Real-time event broadcasting
- Client-side WebSocket integration
- Conflict resolution logic

**Priority**: Low (nice-to-have, complex)

---

### 3. **Row History** - Change Tracking
**Description**: Track all changes made to collection records.

**Features Needed**:
- Change log per record
- Who made the change
- When the change was made
- What fields changed (before/after values)
- Change history UI
- Restore previous versions

**Implementation**:
- History table/entity
- Change tracking middleware
- History API endpoints
- History viewer UI

**Priority**: Medium (useful for audit trails)

---

### 4. **Import** - Bulk Data Import
**Description**: Import data from CSV, Excel, or other formats into collections.

**Features Needed**:
- CSV import
- Excel import
- Field mapping (map import columns to collection fields)
- Data validation during import
- Import preview
- Import history
- Error handling and reporting

**Implementation**:
- Import service
- File parsing (CSV, Excel)
- Field mapping UI
- Import validation
- Batch insert operations

**Priority**: Medium (important for data migration)

---

### 5. **Field Validation Rules** - Data Quality
**Description**: Advanced validation rules for fields beyond basic type checking.

**Features Needed**:
- Custom validation rules per field
- Regex validation
- Range validation (min/max)
- Unique constraint
- Conditional validation
- Validation error messages

**Implementation**:
- Validation rule system
- Rule engine
- Validation UI
- Error display

**Priority**: Medium (improves data quality)

---

## 🎨 Phase 4: Premium Features (Future)

### 1. **Kanban View** - Workflow Management
**Description**: Display records as cards in a kanban board with status columns.

**Features Needed**:
- Status-based grouping
- Drag-and-drop card movement
- Custom status columns
- Card customization
- Swimlanes (optional)

**Priority**: Low (specialized use case)

---

### 2. **Calendar View** - Date Visualization
**Description**: Display records on a calendar based on date fields.

**Features Needed**:
- Date field selection
- Month/week/day views
- Event display
- Date range filtering

**Priority**: Low (specialized use case)

---

### 3. **Automations** - Workflow Automation
**Description**: Automate actions based on collection record changes.

**Features Needed**:
- Trigger conditions
- Action types (update field, send email, etc.)
- Automation builder UI
- Automation execution engine

**Priority**: Low (overlaps with existing flow system)

---

### 4. **Data Sync** - External Data Sources
**Description**: Sync collection data with external sources (APIs, databases, etc.).

**Features Needed**:
- External source configuration
- Sync schedules
- Conflict resolution
- Sync history

**Priority**: Low (complex, specialized)

---

## 📋 Additional Field Types (Not Yet Implemented)

### High Priority Field Types:
1. **Lookup Field** - Reference values from linked rows
   - Pull specific field values from related records
   - Example: Get "name" from linked "user" record

2. **Rollup Field** - Aggregations from linked rows
   - Count, sum, avg, min, max of related records
   - Example: Count of "orders" for a "customer"

3. **Count Field** - Count of related rows
   - Simple count of linked records
   - Auto-updated when relationships change

### Medium Priority Field Types:
4. **Rating Field** - Star rating (1-5)
   - Useful for reviews/feedback
   - Visual star display

5. **Email Field** - Email validation
   - Built-in email format validation
   - Email-specific UI

6. **URL Field** - URL validation
   - Built-in URL format validation
   - Clickable links

7. **Phone Number Field** - Phone validation
   - Phone number format validation
   - International format support

8. **Duration Field** - Time duration
   - Store time durations (hours, minutes, seconds)
   - Duration calculations

9. **Autonumber Field** - Auto-incrementing number
   - Sequential numbering
   - Customizable format

### Low Priority Field Types:
10. **Password Field** - Secure password storage
    - Encrypted storage
    - Never displayed in plain text

11. **UUID Field** - Unique identifier
    - UUID generation
    - Specific use case

---

## 🎯 Recommended Implementation Order

### Next Phase (Phase 2):
1. **Form View** (High Impact) - Enables data collection
2. **Grouping** (High Value) - Essential for data analysis
3. **Aggregations** (High Value) - Works with grouping
4. **Column Management** (Medium Value) - UX improvement
5. **Gallery View** (Medium Value) - Nice visual alternative

### After Phase 2:
1. **Lookup Field** - Extends Link Row functionality
2. **Rollup Field** - Extends Link Row functionality
3. **Import** - Important for data migration
4. **Webhooks** - Enables integrations
5. **Row History** - Audit trail

---

## 📊 Summary

**Completed**: 8 features (Phase 1 - 100%)
**Remaining Phase 2**: 5 features
**Remaining Phase 3**: 5 features
**Remaining Phase 4**: 4 features
**Additional Field Types**: 11 field types

**Total Remaining**: ~25 major features + 11 field types

**Estimated Effort**:
- Phase 2: 3-4 weeks
- Phase 3: 4-6 weeks
- Phase 4: 6-8 weeks
- Field Types: 2-3 weeks

**Total Estimated Effort**: 15-21 weeks for all remaining features

