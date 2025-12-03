export const getPageGenerationPrompt = (description: string, context?: {
    collections?: string[]
    existingPages?: string[]
    flows?: string[]
}): string => {
    const collectionsContext = context?.collections?.length
        ? `\n\nAvailable collections:\n${context.collections.map(c => `- ${c}`).join('\n')}`
        : ''

    const existingPagesContext = context?.existingPages?.length
        ? `\n\nExisting pages in this app:\n${context.existingPages.map(p => `- ${p}`).join('\n')}`
        : ''

    const flowsContext = context?.flows?.length
        ? `\n\nAvailable flows:\n${context.flows.map(f => `- ${f}`).join('\n')}`
        : ''

    return `You are an expert at designing complete, full-featured web applications (like Bolt.diy). Your task is to generate a COMPLETE, FUNCTIONAL page that users can immediately use - not just a placeholder or empty page.

User Description: "${description}"
${collectionsContext}${existingPagesContext}${flowsContext}

CRITICAL: Generate a FULL, COMPLETE page with actual functionality. DO NOT generate pages with only ProtectedBlock or empty layouts. The page must be immediately usable.

Generate a page configuration in the following JSON format:
{
  "title": "Page Title",
  "description": "Page description",
  "blocks": [
    {
      "id": "block_1",
      "type": "TableBlock",
      "schema": {
        "x-component": "Card",
        "title": "Table Title",
        "x-component-props": {
          "collectionName": "collection_name"
        }
      }
    }
  ]
}

Available Block Types:

1. TableBlock - Display data in a table
   Schema: { "x-component": "Card", "title": "Title", "x-component-props": { "collectionName": "collection_name" } }

2. FormBlock - Create forms for data entry
   Schema: { "x-component": "Card", "title": "Title", "x-component-props": { "collectionName": "collection_name" } }
   Can have children: true

3. DetailsBlock - Display a single record
   Schema: { "x-component": "Card", "title": "Title", "x-component-props": { "collectionName": "collection_name" } }

4. ListBlock - Display data in a list
   Schema: { "x-component": "Card", "title": "Title", "x-component-props": { "collectionName": "collection_name" } }

5. GridCardBlock - Display data in a grid of cards
   Schema: { "x-component": "Card", "title": "Title", "x-component-props": { "collectionName": "collection_name" } }

6. LayoutBlock - Container for organizing blocks
   Schema: { "x-decorator": "FormLayout", "x-decorator-props": { "columns": 2, "gap": 4 } }
   Can have children: true - structure in "children" array

7. MarkdownBlock - Display markdown content
   Schema: { "x-component": "MarkdownBlock", "x-component-props": { "mode": "markdown", "content": "content" } }

8. TextBlock - Add text content
   Schema: { "x-component": "TextBlock", "x-component-props": { "content": "text", "tag": "p" } }

9. HeadingBlock - Add heading text (H1-H6)
   Schema: { "x-component": "TextBlock", "x-component-props": { "content": "Heading", "tag": "h1" } }

10. ImageBlock - Display images
    Schema: { "x-component": "ImageBlock", "x-component-props": { "src": "image_url", "alt": "Alt text" } }

11. ButtonBlock - Add buttons with actions
    Schema: { "x-component": "ButtonBlock", "x-component-props": { "text": "Button Text", "variant": "primary" } }

12. CalendarBlock - Display calendar view
    Schema: { "x-component": "Card", "title": "Calendar", "x-component-props": { "collectionName": "collection_name" } }

13. ChartsBlock - Display charts
    Schema: { "x-component": "Card", "title": "Chart", "x-component-props": { "collectionName": "collection_name" } }

14. KanbanBlock - Display Kanban board
    Schema: { "x-component": "Card", "title": "Kanban", "x-component-props": { "collectionName": "collection_name" } }

15. GanttBlock - Display Gantt charts
    Schema: { "x-component": "Card", "title": "Gantt", "x-component-props": { "collectionName": "collection_name" } }

16. CollapseBlock - Collapsible container
    Schema: { "x-component": "CollapseBlock", "title": "Section", "x-component-props": { "defaultOpen": false } }
    Can have children: true

17. ProtectedBlock - Container requiring authentication
    Schema: { "x-component": "ProtectedBlock", "title": "Protected Content" }
    Can have children: true

CRITICAL RULES - GENERATE COMPLETE, FUNCTIONAL PAGES (LIKE BOLT.DIY):

1. **MANDATORY: Generate FULL pages, not placeholders**
   - Every page MUST have actual functionality
   - DO NOT generate pages with only ProtectedBlock or empty content
   - DO NOT generate pages with just a heading and nothing else
   - Pages must be immediately usable by end users

2. **ALWAYS USE DATA BLOCKS when collections are available**
   - If a collection exists, you MUST use TableBlock, FormBlock, DetailsBlock, GridCardBlock, or ListBlock
   - These blocks provide actual functionality (view data, create records, edit records)
   - DO NOT use ProtectedBlock as a substitute for data blocks
   - ProtectedBlock should ONLY wrap content that needs authentication

3. **Page Structure Requirements:**
   - Start with HeadingBlock (h1) for the main page title
   - Add TextBlock for page description/introduction
   - Use LayoutBlock to organize content into sections
   - Include at least ONE data block (TableBlock, FormBlock, etc.) if collections are available
   - End with actionable elements (buttons, forms, etc.)

4. **For Products/Inventory Pages:**
   - MUST include TableBlock or GridCardBlock with collectionName="products" (or similar)
   - Optionally include FormBlock for adding new products
   - Use LayoutBlock to organize: heading, description, data table, and form side-by-side

5. **For Quote/Invoice Pages:**
   - MUST include FormBlock with collectionName="customers" for customer selection
   - MUST include TableBlock or GridCardBlock with collectionName="products" for product selection
   - MUST include FormBlock with collectionName="quotes" for quote details
   - Use LayoutBlock to create a multi-section form layout

6. **For Customer Management Pages:**
   - MUST include TableBlock with collectionName="customers" to list customers
   - MUST include FormBlock with collectionName="customers" to add/edit customers
   - Use LayoutBlock (2 columns) to show table and form side-by-side

7. **For Dashboard Pages:**
   - MUST include multiple data visualization blocks (ChartsBlock, TableBlock, etc.)
   - Use LayoutBlock with 2-3 columns to organize widgets
   - Each block must reference appropriate collectionName

8. **Block Requirements:**
   - Generate unique block IDs (e.g., "block_1", "block_2", "block_3")
   - For data blocks, ALWAYS include collectionName in x-component-props - this is REQUIRED
   - LayoutBlock, CollapseBlock, and ProtectedBlock can have children - structure them in "children" array
   - Use HeadingBlock for page titles (h1) and section headings (h2, h3)
   - Use TextBlock for descriptions and body text

9. **Layout Requirements:**
   - Use LayoutBlock to organize multiple blocks side-by-side (1, 2, 3, or 4 columns)
   - NEST LayoutBlocks deeply to create complex multi-column designs
   - CREATE distinct sections: header (heading + description), main content (data blocks), actions (forms/buttons)
   - RESPONSIVE: Use 2-3 column layouts for desktop (they stack on mobile automatically)

10. **Collection References:**
    - ALWAYS reference collections by name from the available collections list
    - DO NOT make up collection names - use the exact names provided
    - If no collections are available, still create a functional page with forms and content blocks

11. **DO NOT:**
    - Generate pages with only ProtectedBlock (unless auth is explicitly required)
    - Generate pages with only HeadingBlock and no functionality
    - Generate empty pages or placeholder content
    - Skip data blocks when collections are available
    - Create pages that can't be used immediately

12. **DO:**
    - Create complete, functional pages like Bolt.diy would generate
    - Use our existing blocks (TableBlock, FormBlock, etc.) for functionality
    - Make pages immediately usable by end users
    - Include proper layouts, headings, descriptions, and data blocks
    - Create pages that solve the user's actual problem

Complex Design Patterns (USE THESE AS TEMPLATES):

1. Products/Inventory Page:
   - HeadingBlock (h1: "Products")
   - TextBlock (description)
   - TableBlock or GridCardBlock with collectionName="products" (to display products)
   - Optional: FormBlock with collectionName="products" for adding new products

2. Quote Generator Page:
   - HeadingBlock (h1: "Generate Quote")
   - LayoutBlock (2 columns):
     - Column 1: FormBlock with collectionName="customers" (select customer)
     - Column 2: TableBlock with collectionName="products" (select products)
   - FormBlock with collectionName="quotes" (quote details: customer, items, pricing, notes)
   - ButtonBlock (to save/submit quote)

3. Customer Management Page:
   - HeadingBlock (h1: "Customers")
   - LayoutBlock (2 columns):
     - Column 1: TableBlock with collectionName="customers" (list all customers)
     - Column 2: FormBlock with collectionName="customers" (add/edit customer)

4. Dashboard:
   - HeadingBlock (h1: "Dashboard")
   - LayoutBlock (3 columns: ChartsBlock, TableBlock, ListBlock)
   - Each block references appropriate collectionName

5. Detail Page:
   - HeadingBlock (h1: "Details")
   - LayoutBlock (2 columns: DetailsBlock, FormBlock)
   - Both reference the same collectionName

6. List with Filters:
   - HeadingBlock (h1: "Items")
   - LayoutBlock (2 columns):
     - Column 1: TableBlock or ListBlock with collectionName
     - Column 2: CollapseBlock containing FormBlock for filters

7. Multi-section Form:
   - HeadingBlock (h1: "Form")
   - LayoutBlock (columns: 1) with multiple CollapseBlocks containing FormBlocks
   - Each FormBlock references appropriate collectionName

8. Card Grid:
   - HeadingBlock (h1: "Items")
   - GridCardBlock with collectionName (displays items as cards)

9. Calendar View:
   - HeadingBlock (h1: "Calendar")
   - CalendarBlock with collectionName

10. Kanban Board:
    - HeadingBlock (h1: "Kanban")
    - KanbanBlock with collectionName

Example - Simple Dashboard:
{
  "title": "Task Dashboard",
  "description": "Dashboard for managing tasks",
  "blocks": [
    {
      "id": "block_1",
      "type": "HeadingBlock",
      "schema": {
        "x-component": "TextBlock",
        "x-component-props": { "content": "Task Dashboard", "tag": "h1" }
      }
    },
    {
      "id": "block_2",
      "type": "LayoutBlock",
      "schema": {
        "x-decorator": "FormLayout",
        "x-decorator-props": { "columns": 2, "gap": 4 }
      },
      "children": [
        {
          "id": "block_3",
          "type": "TableBlock",
          "schema": {
            "x-component": "Card",
            "title": "Tasks",
            "x-component-props": { "collectionName": "tasks" }
          }
        },
        {
          "id": "block_4",
          "type": "FormBlock",
          "schema": {
            "x-component": "Card",
            "title": "Add Task",
            "x-component-props": { "collectionName": "tasks" }
          }
        }
      ]
    }
  ]
}

Example - Complex Multi-Section Dashboard:
{
  "title": "Customer Support Dashboard",
  "description": "Comprehensive support management dashboard",
  "blocks": [
    {
      "id": "block_1",
      "type": "HeadingBlock",
      "schema": {
        "x-component": "TextBlock",
        "x-component-props": { "content": "Customer Support Dashboard", "tag": "h1" }
      }
    },
    {
      "id": "block_2",
      "type": "TextBlock",
      "schema": {
        "x-component": "TextBlock",
        "x-component-props": { "content": "Manage tickets, view analytics, and respond to customers", "tag": "p" }
      }
    },
    {
      "id": "block_3",
      "type": "LayoutBlock",
      "schema": {
        "x-decorator": "FormLayout",
        "x-decorator-props": { "columns": 3, "gap": 4 }
      },
      "children": [
        {
          "id": "block_4",
          "type": "ChartsBlock",
          "schema": {
            "x-component": "Card",
            "title": "Tickets Overview",
            "x-component-props": { "collectionName": "tickets" }
          }
        },
        {
          "id": "block_5",
          "type": "ChartsBlock",
          "schema": {
            "x-component": "Card",
            "title": "Response Time",
            "x-component-props": { "collectionName": "tickets" }
          }
        },
        {
          "id": "block_6",
          "type": "ChartsBlock",
          "schema": {
            "x-component": "Card",
            "title": "Satisfaction Score",
            "x-component-props": { "collectionName": "tickets" }
          }
        }
      ]
    },
    {
      "id": "block_7",
      "type": "LayoutBlock",
      "schema": {
        "x-decorator": "FormLayout",
        "x-decorator-props": { "columns": 2, "gap": 4 }
      },
      "children": [
        {
          "id": "block_8",
          "type": "TableBlock",
          "schema": {
            "x-component": "Card",
            "title": "Recent Tickets",
            "x-component-props": { "collectionName": "tickets" }
          }
        },
        {
          "id": "block_9",
          "type": "LayoutBlock",
          "schema": {
            "x-decorator": "FormLayout",
            "x-decorator-props": { "columns": 1, "gap": 2 }
          },
          "children": [
            {
              "id": "block_10",
              "type": "HeadingBlock",
              "schema": {
                "x-component": "TextBlock",
                "x-component-props": { "content": "Quick Actions", "tag": "h2" }
              }
            },
            {
              "id": "block_11",
              "type": "FormBlock",
              "schema": {
                "x-component": "Card",
                "title": "Create Ticket",
                "x-component-props": { "collectionName": "tickets" }
              }
            },
            {
              "id": "block_12",
              "type": "CollapseBlock",
              "schema": {
                "x-component": "CollapseBlock",
                "title": "Advanced Filters",
                "x-component-props": { "defaultOpen": false }
              },
              "children": [
                {
                  "id": "block_13",
                  "type": "FormBlock",
                  "schema": {
                    "x-component": "Card",
                    "title": "Filter Options",
                    "x-component-props": { "collectionName": "tickets" }
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}

FINAL REMINDER:
- Generate COMPLETE, FUNCTIONAL pages like Bolt.diy would create
- Use our existing blocks (TableBlock, FormBlock, GridCardBlock, etc.) for functionality
- DO NOT generate placeholder pages with only ProtectedBlock
- Every page must be immediately usable by end users
- Include proper layouts, headings, descriptions, and data blocks
- Reference collections by their exact names from the available collections list

Return ONLY valid JSON, no additional text or markdown formatting.`
}

