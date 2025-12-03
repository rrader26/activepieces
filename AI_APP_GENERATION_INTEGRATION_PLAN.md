# AI App Generation Integration Plan

## Overview

This document outlines the plan to integrate Bolt's AI-powered app generation capabilities into ActivePieces, enabling users to generate complete applications using natural language prompts. The system will generate pages, collections, and flows that work together seamlessly.

## Architecture

### Core Components

1. **AI Service Layer** (`packages/server/api/src/app/ai/app-generator/`)
   - LLM integration (OpenAI, Anthropic, etc.)
   - Prompt engineering for ActivePieces-specific generation
   - Code generation orchestration

2. **App Generator Service** (`packages/server/api/src/app/ai/app-generator/app-generator.service.ts`)
   - Main service that coordinates generation of pages, collections, and flows
   - Understands relationships between components
   - Validates generated components

3. **Component Generators**
   - **Collection Generator** - Generates collection schemas from descriptions
   - **Page Generator** - Generates page blocks and layouts from descriptions
   - **Flow Generator** - Generates flows that connect pages and collections

4. **Frontend Integration** (`packages/react-ui/src/features/ai-app-generator/`)
   - Chat interface for AI app generation
   - Preview and edit generated components
   - Deploy generated apps

## Implementation Phases

### Phase 1: Foundation - AI Service Integration

**Goal**: Set up LLM integration and basic prompt system

**Tasks**:
1. Create AI service abstraction layer
   - File: `packages/server/api/src/app/ai/app-generator/ai-service.ts`
   - Support multiple providers (OpenAI, Anthropic, etc.)
   - Use existing AI SDK integration from ActivePieces

2. Create prompt templates
   - File: `packages/server/api/src/app/ai/app-generator/prompts/`
   - Collection generation prompts
   - Page generation prompts
   - Flow generation prompts
   - Combined app generation prompts

3. Create API endpoint for AI generation
   - File: `packages/server/api/src/app/ai/app-generator/app-generator.controller.ts`
   - Endpoint: `POST /v1/ai/generate-app`
   - Endpoint: `POST /v1/ai/generate-collection`
   - Endpoint: `POST /v1/ai/generate-page`
   - Endpoint: `POST /v1/ai/generate-flow`

**Files to Create**:
```
packages/server/api/src/app/ai/app-generator/
├── ai-service.ts
├── app-generator.service.ts
├── app-generator.controller.ts
├── prompts/
│   ├── collection-prompt.ts
│   ├── page-prompt.ts
│   ├── flow-prompt.ts
│   └── app-prompt.ts
└── types.ts
```

### Phase 2: Collection Generator

**Goal**: Generate collections from natural language descriptions

**Tasks**:
1. Create collection generator service
   - File: `packages/server/api/src/app/ai/app-generator/generators/collection-generator.ts`
   - Parse natural language to extract:
     - Collection name
     - Fields and types
     - Relationships
     - Validation rules

2. Integrate with existing collection API
   - Use `CollectionManager.defineCollection()` to create collections
   - Validate generated schemas

3. Create prompt template for collections
   - Include examples of collection schemas
   - Include field type mappings
   - Include relationship patterns

**Example Prompt**:
```
Generate a collection schema for: "A task management app with tasks that have title, description, due date, status, and assigned user"

Expected output format:
{
  "name": "tasks",
  "label": "Tasks",
  "description": "Task management collection",
  "fields": [
    { "name": "title", "type": "string", "required": true },
    { "name": "description", "type": "text" },
    { "name": "due_date", "type": "date" },
    { "name": "status", "type": "string", "defaultValue": "pending" },
    { "name": "assigned_user_id", "type": "string" }
  ]
}
```

### Phase 3: Page Generator

**Goal**: Generate pages with blocks from natural language descriptions

**Tasks**:
1. Create page generator service
   - File: `packages/server/api/src/app/ai/app-generator/generators/page-generator.ts`
   - Parse natural language to extract:
     - Page layout
     - Block types and configurations
     - Data bindings to collections
     - Navigation structure

2. Map descriptions to block types
   - Table blocks for list views
   - Form blocks for create/edit
   - Details blocks for view
   - Layout blocks for structure

3. Generate block configurations
   - Collection references
   - Field mappings
   - Action configurations
   - Flow triggers

**Example Prompt**:
```
Generate a page for: "A task list page with a table showing all tasks, ability to filter by status, and a button to create new tasks"

Expected output format:
{
  "title": "Tasks",
  "blocks": [
    {
      "type": "TableBlock",
      "props": {
        "collection": "tasks",
        "columns": ["title", "status", "due_date"],
        "filters": [
          { "field": "status", "operator": "equals", "value": "{{statusFilter}}" }
        ],
        "actions": [
          { "type": "create", "label": "New Task", "flowId": "create-task-flow" }
        ]
      }
    }
  ]
}
```

### Phase 4: Flow Generator

**Goal**: Generate flows that connect pages and collections

**Tasks**:
1. Create flow generator service
   - File: `packages/server/api/src/app/ai/app-generator/generators/flow-generator.ts`
   - Parse natural language to extract:
     - Trigger type (webhook, page action, etc.)
     - Actions sequence
     - Data transformations
     - Collection operations

2. Map descriptions to flow operations
   - Collection CRUD operations
   - Email notifications
   - Data transformations
   - External API calls

3. Generate flow structure
   - Trigger configuration
   - Action chain
   - Error handling

**Example Prompt**:
```
Generate a flow for: "When a new task is created, send an email to the assigned user and update the task status to 'notified'"

Expected output format:
{
  "displayName": "Task Creation Notification",
  "trigger": {
    "type": "PIECE",
    "settings": {
      "pieceName": "@activepieces/piece-collections",
      "triggerName": "newRecord",
      "collection": "tasks"
    }
  },
  "actions": [
    {
      "type": "PIECE",
      "name": "send_email",
      "settings": {
        "pieceName": "@activepieces/piece-smtp",
        "actionName": "sendEmail",
        "to": "{{trigger.body.assigned_user_email}}",
        "subject": "New Task Assigned",
        "body": "You have been assigned a new task: {{trigger.body.title}}"
      }
    },
    {
      "type": "PIECE",
      "name": "update_task",
      "settings": {
        "pieceName": "@activepieces/piece-collections",
        "actionName": "updateRecord",
        "collection": "tasks",
        "recordId": "{{trigger.body.id}}",
        "data": {
          "status": "notified"
        }
      }
    }
  ]
}
```

### Phase 5: Unified App Generator

**Goal**: Generate complete apps with pages, collections, and flows working together

**Tasks**:
1. Create unified app generator
   - File: `packages/server/api/src/app/ai/app-generator/generators/app-generator.ts`
   - Orchestrate collection, page, and flow generation
   - Understand relationships between components
   - Generate navigation structure

2. Create comprehensive prompt system
   - Multi-step generation process
   - Context awareness between components
   - Validation and error handling

3. Generate complete app structure
   - Collections first (data layer)
   - Flows second (logic layer)
   - Pages last (presentation layer)
   - Navigation and routing

**Example Flow**:
```
User prompt: "Create a task management app with tasks, users, and projects. Users can create tasks, assign them to projects, and get email notifications when tasks are due."

Generation process:
1. Generate collections:
   - tasks (title, description, due_date, status, user_id, project_id)
   - users (name, email)
   - projects (name, description)

2. Generate flows:
   - create-task (webhook trigger -> create record -> send notification)
   - task-due-reminder (schedule trigger -> check due tasks -> send emails)

3. Generate pages:
   - Tasks list page (table with filters)
   - Task detail page (form for create/edit)
   - Projects page (table with project list)
   - Dashboard (overview with stats)

4. Link components:
   - Page actions trigger flows
   - Flows update collections
   - Pages display collection data
```

### Phase 6: Frontend Integration

**Goal**: Create UI for AI app generation

**Tasks**:
1. Create AI app generator feature
   - File: `packages/react-ui/src/features/ai-app-generator/`
   - Chat interface component
   - Generation progress indicator
   - Preview and edit generated components

2. Create chat interface
   - File: `packages/react-ui/src/features/ai-app-generator/components/chat-interface.tsx`
   - Message history
   - Streaming responses
   - Quick actions (edit, deploy, regenerate)

3. Create preview/editor
   - File: `packages/react-ui/src/features/ai-app-generator/components/app-preview.tsx`
   - Show generated components
   - Allow editing before deployment
   - Test generated flows

4. Add to navigation
   - Add "AI App Builder" to main menu
   - Create dedicated route: `/ai-app-builder`

**Files to Create**:
```
packages/react-ui/src/features/ai-app-generator/
├── index.ts
├── components/
│   ├── chat-interface.tsx
│   ├── app-preview.tsx
│   ├── generation-progress.tsx
│   └── component-editor.tsx
├── lib/
│   ├── ai-app-generator-api.ts
│   └── ai-app-generator-hooks.ts
└── routes/
    └── ai-app-builder.tsx
```

## Technical Details

### LLM Integration

Use existing ActivePieces AI infrastructure:
- File: `packages/server/api/src/app/ai/providers/`
- Support for OpenAI, Anthropic, and other providers
- Use `@activepieces/common-ai` package

### Prompt Engineering

Key principles:
1. **Structured Output**: Use JSON schema for consistent output
2. **Context Awareness**: Include existing collections, pages, and flows in context
3. **Validation**: Validate generated components before creation
4. **Iterative Refinement**: Allow users to refine generated components

### Error Handling

1. **Validation Errors**: Catch schema validation errors and provide feedback
2. **Generation Errors**: Handle LLM errors gracefully
3. **API Errors**: Handle collection/page/flow creation errors
4. **User Feedback**: Provide clear error messages and suggestions

### Security Considerations

1. **API Key Management**: Use existing platform API key management
2. **Rate Limiting**: Implement rate limiting for AI generation
3. **Cost Management**: Track and limit AI usage costs
4. **Input Validation**: Sanitize user prompts to prevent injection attacks

## API Design

### Generate Complete App

```typescript
POST /v1/ai/generate-app
Body: {
  prompt: string;
  options?: {
    includeCollections?: boolean;
    includePages?: boolean;
    includeFlows?: boolean;
    model?: string;
  };
}

Response: {
  app: {
    collections: Collection[];
    pages: PageDefinition[];
    flows: PopulatedFlow[];
  };
  metadata: {
    generationTime: number;
    tokensUsed: number;
    model: string;
  };
}
```

### Generate Collection

```typescript
POST /v1/ai/generate-collection
Body: {
  description: string;
  context?: {
    existingCollections?: string[];
    relatedCollections?: string[];
  };
}

Response: {
  collection: CollectionOptions;
  explanation: string;
}
```

### Generate Page

```typescript
POST /v1/ai/generate-page
Body: {
  description: string;
  context?: {
    collections?: string[];
    existingPages?: string[];
    flows?: string[];
  };
}

Response: {
  page: PageDefinition;
  explanation: string;
}
```

### Generate Flow

```typescript
POST /v1/ai/generate-flow
Body: {
  description: string;
  context?: {
    collections?: string[];
    pages?: string[];
    existingFlows?: string[];
  };
}

Response: {
  flow: FlowVersion;
  explanation: string;
}
```

## Integration with Existing Systems

### Collections Integration
- Use `CollectionManager.defineCollection()` from `packages/server/api/src/app/data-models/collection-manager.ts`
- Leverage existing collection API endpoints

### Pages Integration
- Use `PageManagerPlugin` from `packages/server/api/src/app/page-builder/page-manager-plugin.ts`
- Leverage existing page API endpoints

### Flows Integration
- Use `flowService.create()` from `packages/server/api/src/app/flows/flow/flow.service.ts`
- Use `flowOperations.apply()` for flow structure
- Leverage existing flow API endpoints

## Future Enhancements

1. **Template System**: Pre-built app templates
2. **Iterative Refinement**: Chat-based refinement of generated apps
3. **Multi-step Generation**: Break complex apps into steps
4. **Code Export**: Export generated apps as code
5. **Version Control**: Track changes to generated components
6. **Collaboration**: Share and collaborate on generated apps

## Testing Strategy

1. **Unit Tests**: Test individual generators
2. **Integration Tests**: Test full app generation flow
3. **E2E Tests**: Test UI and user workflows
4. **Prompt Testing**: Test various prompt variations
5. **Error Handling Tests**: Test error scenarios

## Documentation

1. **User Guide**: How to use AI app generation
2. **API Documentation**: API endpoint documentation
3. **Prompt Guide**: Best practices for prompts
4. **Examples**: Example prompts and generated apps

## Success Metrics

1. **Generation Success Rate**: % of successful generations
2. **User Satisfaction**: User feedback on generated apps
3. **Time to App**: Time from prompt to working app
4. **Edit Rate**: How often users edit generated components
5. **Deployment Rate**: % of generated apps that get deployed


