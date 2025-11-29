/**
 * Schema Component System
 * 
 * JSON-driven component system for building dynamic UIs.
 */

// Core
export * from './types'
export * from './component-registry'
export * from './schema-renderer'

// Components
export * from './components'

// Decorators
export * from './decorators'

// Initialize default components
import { componentRegistry } from './component-registry'
import { SchemaInput } from './components/schema-input'
import { SchemaSelect } from './components/schema-select'
import { SchemaTextarea } from './components/schema-textarea'
import { SchemaButton } from './components/schema-button'
import { SchemaCard } from './components/schema-card'
import { SchemaCheckbox } from './components/schema-checkbox'
import { FormItemDecorator } from './decorators/form-item-decorator'
import { FormLayoutDecorator } from './decorators/form-layout-decorator'

// Register default components
componentRegistry.registerComponent({
    name: 'Input',
    component: SchemaInput,
    description: 'Text input field',
})

componentRegistry.registerComponent({
    name: 'Select',
    component: SchemaSelect,
    description: 'Dropdown select field',
})

componentRegistry.registerComponent({
    name: 'Textarea',
    component: SchemaTextarea,
    description: 'Multi-line text input',
})

componentRegistry.registerComponent({
    name: 'Button',
    component: SchemaButton,
    description: 'Button component',
})

componentRegistry.registerComponent({
    name: 'Card',
    component: SchemaCard,
    description: 'Card container',
})

componentRegistry.registerComponent({
    name: 'Checkbox',
    component: SchemaCheckbox,
    description: 'Checkbox input field',
})

// Register default decorators
componentRegistry.registerDecorator({
    name: 'FormItem',
    component: FormItemDecorator,
})

componentRegistry.registerDecorator({
    name: 'FormLayout',
    component: FormLayoutDecorator,
})

