# Schema Component System

A JSON-driven component system for building dynamic UIs. Inspired by NocoBase's schema component system, adapted for Activepieces.

## Overview

The Schema Component System allows you to:
- Define UIs using JSON schemas
- Register custom components dynamically
- Build forms, layouts, and pages from configuration
- Integrate with collections for data binding

## Quick Start

### Basic Usage

```tsx
import { SchemaRenderer, ComponentRegistryContext } from '@/features/page-builder/schema-component'

const schema = {
  'x-component': 'Input',
  'x-decorator': 'FormItem',
  title: 'Name',
  name: 'name',
  required: true,
  'x-component-props': {
    placeholder: 'Enter your name',
  },
}

function MyForm() {
  const [value, setValue] = useState('')
  
  return (
    <ComponentRegistryContext.Provider value={componentRegistry}>
      <SchemaRenderer
        schema={schema}
        value={value}
        onChange={setValue}
      />
    </ComponentRegistryContext.Provider>
  )
}
```

### Complex Form Example

```tsx
const formSchema = {
  'x-decorator': 'FormLayout',
  'x-decorator-props': {
    columns: 2,
  },
  properties: {
    firstName: {
      'x-component': 'Input',
      'x-decorator': 'FormItem',
      title: 'First Name',
      name: 'firstName',
      required: true,
    },
    lastName: {
      'x-component': 'Input',
      'x-decorator': 'FormItem',
      title: 'Last Name',
      name: 'lastName',
      required: true,
    },
    email: {
      'x-component': 'Input',
      'x-decorator': 'FormItem',
      title: 'Email',
      name: 'email',
      type: 'email',
      required: true,
    },
    country: {
      'x-component': 'Select',
      'x-decorator': 'FormItem',
      title: 'Country',
      name: 'country',
      'x-component-props': {
        options: [
          { label: 'USA', value: 'us' },
          { label: 'Canada', value: 'ca' },
        ],
      },
    },
  },
}
```

## Available Components

### Form Components

- **Input** - Text input field
  ```json
  {
    "x-component": "Input",
    "x-component-props": {
      "type": "text|number|email|password",
      "placeholder": "Enter text"
    }
  }
  ```

- **Select** - Dropdown select
  ```json
  {
    "x-component": "Select",
    "x-component-props": {
      "options": [
        { "label": "Option 1", "value": "opt1" }
      ]
    }
  }
  ```

- **Textarea** - Multi-line text input
  ```json
  {
    "x-component": "Textarea",
    "x-component-props": {
      "rows": 4
    }
  }
  ```

### Layout Components

- **Card** - Container with header and content
  ```json
  {
    "x-component": "Card",
    "title": "Card Title",
    "description": "Card description"
  }
  ```

- **Button** - Button component
  ```json
  {
    "x-component": "Button",
    "x-component-props": {
      "variant": "default|outline|destructive",
      "size": "default|sm|lg"
    }
  }
  ```

## Decorators

Decorators wrap components to provide additional functionality:

- **FormItem** - Adds label, description, and error handling
- **FormLayout** - Provides grid layout for form fields

## Registering Custom Components

```tsx
import { componentRegistry } from '@/features/page-builder/schema-component'

componentRegistry.registerComponent({
  name: 'MyCustomComponent',
  component: MyCustomComponent,
  description: 'My custom component',
  defaultProps: {
    // Default props
  },
})
```

## Schema Properties

### Component Properties

- `x-component` - Component name (required)
- `x-component-props` - Props to pass to component
- `x-decorator` - Decorator name
- `x-decorator-props` - Props to pass to decorator
- `title` - Component title/label
- `description` - Component description
- `name` - Field name (for forms)
- `default` - Default value
- `required` - Required field
- `x-validator` - Validation rules
- `x-read-pretty` - Read-only mode
- `x-disabled` - Disabled state
- `x-hidden` - Hidden component
- `properties` - Child components (for containers)
- `items` - Array item schema

### Validation Rules

```json
{
  "x-validator": [
    {
      "type": "string",
      "required": true,
      "min": 3,
      "max": 100,
      "message": "Must be between 3 and 100 characters"
    }
  ]
}
```

## Integration with Collections

The schema component system can be integrated with the collection system for data binding:

```tsx
import { collectionManager } from '@/app/data-models'

// Get collection schema
const collection = collectionManager.getCollection('my-collection')
const schema = collectionToSchema(collection)

// Render form
<SchemaRenderer schema={schema} />
```

## Future Enhancements

- [ ] Table/List components
- [ ] Chart components
- [ ] Date/Time pickers
- [ ] File upload components
- [ ] Rich text editor
- [ ] Collection data binding
- [ ] Form validation integration
- [ ] Block system integration

## See Also

- [NocoBase Schema Component Docs](https://docs.nocobase.com/)
- [Data Model Abstraction Layer](../../../../DATA_MODEL_LAYER_IMPLEMENTATION.md)

