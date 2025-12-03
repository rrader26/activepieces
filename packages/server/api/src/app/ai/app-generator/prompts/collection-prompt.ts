export const getCollectionGenerationPrompt = (description: string, context?: {
    existingCollections?: string[]
    relatedCollections?: string[]
}): string => {
    const existingCollectionsContext = context?.existingCollections?.length
        ? `\n\nExisting collections in this app:\n${context.existingCollections.map(c => `- ${c}`).join('\n')}`
        : ''

    const relatedCollectionsContext = context?.relatedCollections?.length
        ? `\n\nRelated collections that this collection should reference:\n${context.relatedCollections.map(c => `- ${c}`).join('\n')}`
        : ''

    return `You are an expert at designing database schemas. Generate a collection schema based on the user's description.

User Description: "${description}"
${existingCollectionsContext}${relatedCollectionsContext}

Generate a collection schema in the following JSON format:
{
  "name": "collection_name_in_snake_case",
  "label": "Human Readable Label",
  "description": "Brief description of the collection",
  "fields": [
    {
      "name": "field_name",
      "type": "string" | "text" | "number" | "boolean" | "date" | "json",
      "label": "Field Label",
      "required": true | false,
      "defaultValue": "optional default value"
    }
  ]
}

Field Type Guidelines:
- "string": Short text (titles, names, emails, IDs, etc.) - max 255 chars
- "text": Long text (descriptions, content, notes) - unlimited length
- "number": Numeric values (use for general numbers)
- "integer": Whole numbers only (IDs, counts, quantities)
- "float": Decimal numbers (prices, percentages, measurements)
- "boolean": True/false values (is_active, is_published, etc.)
- "date": Date only (birthday, start_date)
- "datetime": Date and time (created_at, updated_at, due_date)
- "json": Complex nested data (metadata, settings, configuration)
- "jsonb": JSON stored as binary (same as json, but more efficient for PostgreSQL)
- "array": Array of values (tags, categories, list items) - requires elementType
- "relation": Relationship to another collection (belongsTo, hasMany, etc.)

Relation Types:
- "belongsTo": Many-to-one relationship (e.g., task belongs to project)
- "hasMany": One-to-many relationship (e.g., project has many tasks)
- "hasOne": One-to-one relationship (e.g., user has one profile)
- "belongsToMany": Many-to-many relationship (e.g., users belong to many teams)

Important Rules:
1. Collection name must be lowercase, snake_case, and URL-safe (only letters, numbers, underscores, hyphens)
2. Field names must be lowercase, snake_case, and URL-safe
3. Include all fields mentioned in the description
4. DO NOT add "id", "created_at", "updated_at" - these are automatically added by the system
5. For relationships, use relation field types (belongsTo, hasMany, etc.) with target collection name
6. For foreign keys, use "belongsTo" relation type with target collection
7. Set appropriate required flags based on the description
8. Provide sensible defaults where appropriate
9. Use "string" for short text, "text" for long content
10. Use "integer" for whole numbers, "float" for decimals
11. Use "datetime" for timestamps, "date" for date-only fields
12. For arrays, include elementType (e.g., { type: "array", elementType: "string" })

Return ONLY valid JSON, no additional text or markdown formatting.

Example Output:
{
  "name": "tasks",
  "label": "Tasks",
  "description": "Task management collection",
  "fields": [
    {
      "name": "title",
      "type": "string",
      "label": "Title",
      "required": true
    },
    {
      "name": "description",
      "type": "text",
      "label": "Description"
    },
    {
      "name": "due_date",
      "type": "datetime",
      "label": "Due Date"
    },
    {
      "name": "status",
      "type": "string",
      "label": "Status",
      "defaultValue": "pending"
    },
    {
      "name": "priority",
      "type": "integer",
      "label": "Priority",
      "defaultValue": 0
    },
    {
      "name": "assigned_user_id",
      "type": "string",
      "label": "Assigned User ID"
    },
    {
      "name": "tags",
      "type": "array",
      "elementType": "string",
      "label": "Tags"
    },
    {
      "name": "metadata",
      "type": "json",
      "label": "Metadata"
    }
  ]
}`
}

