# Page Builder TODO List

This document tracks all tasks for the Page Builder feature implementation.

## Completed Tasks ✅

1. ✅ **Add active/enabled field to page entity and database schema**
   - Added `active` boolean field to `PageDefinition` entity
   - Created database migration

2. ✅ **Update page API to support active/enabled field**
   - Updated create/update endpoints to handle `active` field
   - Added filtering by active status

3. ✅ **Add UI toggle for page active status in pages list**
   - Added switch component in pages table
   - Implemented toggle handler

4. ✅ **Create navigation menu data structure (stored in master page metadata)**
   - Added `navigationMenu` JSONB field to `PageDefinition`
   - Defined `NavigationMenuItem` interface

5. ✅ **Create master page concept and UI for managing navigation menu**
   - Added `isMaster` boolean field
   - Implemented master page designation logic
   - Added UI to set master page

6. ✅ **Create Navigation block component to render menu**
   - Created `NavigationBlock` component
   - Supports horizontal/vertical orientation
   - Renders menu from master page

7. ✅ **Add navigation menu management UI (add/remove/reorder pages)**
   - Created `NavigationMenuDialog` component
   - Drag-and-drop reordering
   - Add/remove pages from menu
   - Edit menu item labels

11. ✅ **Add URL generation for pages - generate unique URLs for each page**
   - Added `slug`, `url`, and `customDomain` fields
   - Implemented `slugify()` function
   - Auto-generate slugs from titles
   - Unique slug validation per platform
   - URL settings dialog in page editor

12. ✅ **Add custom domain support - allow users to configure custom domains for their pages**
   - Domain format validation (regex)
   - Domain uniqueness checking per platform
   - DNS configuration instructions UI
   - Public API endpoint to get page by domain (`/v1/pages/by-domain/:domain`)
   - Domain validation in create/update endpoints
   - Custom domain field in URL settings dialog

19. ✅ **Add properties panels for all new blocks (iframe, kanban, calendar, charts, action panel, collapse, gantt, markdown)**
   - Iframe: src, width, height, allowFullScreen
   - Kanban: collection, status field, title field, columns
   - Calendar: collection, date field, title field
   - Charts: collection, chart type, x/y axis fields
   - Action Panel: actions array configuration
   - Collapse: title, defaultOpen
   - Gantt: collection, start/end date fields, title field
   - Markdown: content textarea

20. ✅ **Ensure all blocks show live previews in edit mode as properties are configured**
   - Updated all new blocks to show previews in edit mode
   - Consistent styling with border-dashed for edit mode
   - Placeholder messages when not configured

## Pending Tasks 📋

### Custom Domain & Authentication

~~12. **Add custom domain support - allow users to configure custom domains for their pages**~~ ✅ COMPLETED
    - ✅ Domain validation
    - ✅ DNS configuration guidance
    - ⏳ SSL certificate management (requires infrastructure)
    - ⏳ Domain routing logic (requires reverse proxy configuration)

13. **Implement user authentication system for custom pages - allow customers to create apps with login/register for their clients**
    - User registration/login pages
    - Authentication middleware
    - User management UI
    - Role-based access control
    - Session management

### Flow Integration

14. **Add flow trigger capability to form blocks - allow form submissions to trigger custom flows**
    - Flow selector in form block properties
    - Form data mapping to flow inputs
    - Flow execution on form submit
    - Success/error handling

15. **Add flow trigger capability to details blocks - allow actions on details pages to trigger flows**
    - Action buttons configuration
    - Flow selection for actions
    - Record data passing to flows

16. **Add flow trigger capability to button blocks - allow button clicks to trigger flows**
    - Flow selector in button properties
    - Context data passing
    - Flow execution on click

17. **Create flow selector UI component for block properties panels**
    - Flow search and filter
    - Flow preview
    - Input mapping interface
    - Flow status indicators

18. **Implement flow execution API integration - pass form data/record data to flows**
    - Flow execution endpoint
    - Data transformation layer
    - Error handling and retries
    - Flow result handling

### Plugin Framework & Marketplace

21. **Create plugin framework for page builder blocks - allow developers to build custom block plugins**
    - Plugin architecture design
    - Plugin loader system
    - Block registration API
    - Plugin lifecycle management

22. **Design plugin API/SDK for block development - provide hooks, utilities, and type definitions**
    - TypeScript SDK package
    - React hooks for blocks
    - Utility functions
    - Type definitions
    - Development tools

23. **Build plugin management system - install, uninstall, enable/disable plugins**
    - Plugin installation UI
    - Plugin list/management page
    - Enable/disable toggles
    - Plugin dependencies handling

24. **Create plugin marketplace UI - browse, search, and discover plugins**
    - Marketplace page design
    - Search and filtering
    - Plugin cards with previews
    - Categories and tags
    - Ratings and reviews display

25. **Implement plugin marketplace backend - store plugin metadata, versions, ratings, downloads**
    - Plugin database schema
    - Plugin storage system
    - Version management
    - Rating/review system
    - Download tracking

26. **Add plugin validation and security - verify plugin code, sandbox execution, permissions**
    - Code validation
    - Security scanning
    - Sandbox environment
    - Permission system
    - Audit logging

27. **Build plugin developer portal - documentation, examples, submission process**
    - Developer documentation
    - Code examples and templates
    - Plugin submission workflow
    - Review and approval process
    - Developer dashboard

28. **Implement plugin versioning and updates - handle plugin updates, compatibility checks**
    - Version management
    - Update notifications
    - Compatibility checking
    - Automatic updates
    - Rollback capability

### Feature Flags & Subscription Integration

29. **Add feature flag system for pages - enable/disable page builder based on subscription tier**
    - Feature flag definition for pages
    - Subscription plan integration
    - Enable/disable logic

30. **Add feature flag system for collections - enable/disable collections based on subscription tier**
    - Feature flag definition for collections
    - Subscription plan integration
    - Enable/disable logic

31. **Integrate pages feature flag with subscription plans - add as add-on or higher tier feature**
    - Subscription plan configuration
    - Add-on pricing model
    - Tier-based access control

32. **Integrate collections feature flag with subscription plans - add as add-on or higher tier feature**
    - Subscription plan configuration
    - Add-on pricing model
    - Tier-based access control

33. **Add UI checks to hide/show pages and collections based on feature flags**
    - Navigation menu filtering
    - Route protection
    - Upgrade prompts
    - Feature unavailable messages

34. **Add API middleware to enforce feature flag restrictions for pages and collections endpoints**
    - Middleware for page endpoints
    - Middleware for collection endpoints
    - Error responses for unauthorized access
    - Feature flag validation

### DNS Routing & Domain Management

35. **Create DNS routing management UI in platform admin -> Setup - manage custom domain routing for flows and pages**
    - Admin UI in Setup section
    - Domain list with status
    - Add/edit/delete domain routing rules
    - Visual routing configuration
    - Support for both flows and custom pages

36. **Implement DNS record validation and verification - check CNAME/A records for custom domains**
    - DNS lookup functionality
    - CNAME record validation
    - A record validation
    - Real-time DNS status checking
    - Validation feedback in UI

37. **Add domain routing configuration - map custom domains to flows and pages**
    - Routing rule data model
    - Domain to flow/page mapping
    - Path-based routing rules
    - Subdomain routing support
    - Wildcard domain support

38. **Create domain status monitoring - track DNS propagation, SSL certificate status**
    - DNS propagation tracking
    - SSL certificate status monitoring
    - Domain health checks
    - Status dashboard
    - Alert notifications

39. **Add domain routing API endpoints - CRUD operations for domain routing rules**
    - Create routing rule endpoint
    - List routing rules endpoint
    - Update routing rule endpoint
    - Delete routing rule endpoint
    - Domain validation endpoint

40. **Implement reverse proxy configuration generation - generate nginx/traefik configs for custom domains**
    - Nginx configuration generator
    - Traefik configuration generator
    - SSL certificate integration
    - Load balancer configuration
    - Configuration export/download

### AI Co-Pilot Chatbot

41. **Create co-pilot chatbot UI component - chat interface for AI assistance in page builder**
    - Chat interface design
    - Message history
    - Typing indicators
    - Code block rendering
    - Suggestion cards

42. **Integrate AI/LLM service for co-pilot - connect to OpenAI/Anthropic or similar for natural language processing**
    - LLM API integration
    - API key management
    - Model selection (GPT-4, Claude, etc.)
    - Rate limiting and cost management
    - Error handling and fallbacks

43. **Build prompt engineering system for page generation - convert natural language to page configurations**
    - Natural language to JSON schema conversion
    - Block type detection from descriptions
    - Layout generation from requirements
    - Field mapping and configuration

44. **Implement page builder code generation - generate blocks, layouts, and configurations from prompts**
    - Block instance generation
    - Schema generation
    - Property configuration
    - Layout structure creation
    - Validation and error handling

45. **Add flow linking assistant - help users connect pages to flows through chat prompts**
    - Flow discovery and search
    - Flow recommendation based on page content
    - Automatic flow connection
    - Flow input/output mapping
    - Integration testing

46. **Create collection/table generation from prompts - generate schema and fields from natural language descriptions**
    - Schema generation from descriptions
    - Field type inference
    - Relationship detection
    - Validation rules generation
    - Index and constraint creation

47. **Build context awareness system - chatbot understands current page/collection/flow context**
    - Current page context tracking
    - Collection context awareness
    - Flow context understanding
    - User intent detection
    - Contextual suggestions

48. **Implement code preview and confirmation - show generated code/config before applying changes**
    - Preview panel for generated code
    - Diff view for changes
    - User confirmation dialog
    - Rollback capability
    - Undo/redo support

49. **Add multi-step conversation support - handle complex requests that require multiple steps**
    - Conversation state management
    - Multi-turn dialogue handling
    - Clarification questions
    - Progressive refinement
    - Task completion tracking

50. **Create co-pilot suggestions and recommendations - proactive suggestions based on user actions**
    - Context-aware suggestions
    - Best practice recommendations
    - Performance optimization tips
    - Accessibility suggestions
    - Security recommendations

## Notes

- Tasks are numbered but some numbers are skipped (e.g., 8-10, 12-18) - these were likely completed or merged into other tasks
- Focus areas:
  1. Custom domain support and authentication
  2. Flow integration for blocks
  3. Plugin framework and marketplace

## Priority Order

1. Custom domain support (#12) ✅
2. Flow integration (#14-18)
3. User authentication (#13)
4. Feature flags & subscription integration (#29-34)
5. DNS routing & domain management (#35-40)
6. AI Co-Pilot Chatbot (#41-50)
7. Plugin framework (#21-28)

