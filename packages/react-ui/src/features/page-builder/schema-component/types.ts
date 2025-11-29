/**
 * Schema Component Types
 * 
 * Types for the JSON-driven component system.
 */

import { ReactNode } from 'react'

/**
 * Component schema definition
 */
export interface ComponentSchema {
    /**
     * Component type/name (e.g., 'Input', 'Button', 'Card')
     * Optional for container schemas that only have properties
     */
    'x-component'?: string
    
    /**
     * Component props
     */
    'x-component-props'?: Record<string, any>
    
    /**
     * Component decorator (wrapper)
     */
    'x-decorator'?: string
    
    /**
     * Decorator props
     */
    'x-decorator-props'?: Record<string, any>
    
    /**
     * Component title/label
     */
    title?: string
    
    /**
     * Component description
     */
    description?: string
    
    /**
     * Field name (for form fields)
     */
    name?: string
    
    /**
     * Default value
     */
    default?: any
    
    /**
     * Required field
     */
    required?: boolean
    
    /**
     * Validation rules
     */
    'x-validator'?: ValidationRule[]
    
    /**
     * Read-only
     */
    'x-read-pretty'?: boolean
    
    /**
     * Disabled
     */
    'x-disabled'?: boolean
    
    /**
     * Hidden
     */
    'x-hidden'?: boolean
    
    /**
     * Child components
     */
    properties?: Record<string, ComponentSchema>
    
    /**
     * Array items schema (for array fields)
     */
    items?: ComponentSchema
    
    /**
     * Additional properties
     */
    [key: string]: any
}

/**
 * Validation rule
 */
export interface ValidationRule {
    /**
     * Validation type
     */
    type?: 'string' | 'number' | 'boolean' | 'array' | 'object'
    
    /**
     * Required validation
     */
    required?: boolean
    
    /**
     * Minimum length/value
     */
    min?: number
    
    /**
     * Maximum length/value
     */
    max?: number
    
    /**
     * Pattern (regex)
     */
    pattern?: string
    
    /**
     * Custom message
     */
    message?: string
    
    /**
     * Custom validator function
     */
    validator?: (value: any) => boolean | string
}

/**
 * Component registry entry
 */
export interface ComponentRegistryEntry {
    /**
     * Component name
     */
    name: string
    
    /**
     * React component
     */
    component: React.ComponentType<any>
    
    /**
     * Default props
     */
    defaultProps?: Record<string, any>
    
    /**
     * Component description
     */
    description?: string
}

/**
 * Decorator registry entry
 */
export interface DecoratorRegistryEntry {
    /**
     * Decorator name
     */
    name: string
    
    /**
     * React component (wrapper)
     */
    component: React.ComponentType<any>
    
    /**
     * Default props
     */
    defaultProps?: Record<string, any>
}

/**
 * Schema component context
 */
export interface SchemaComponentContext {
    /**
     * Current schema
     */
    schema: ComponentSchema
    
    /**
     * Field value
     */
    value?: any
    
    /**
     * Field onChange handler
     */
    onChange?: (value: any) => void
    
    /**
     * Field errors
     */
    errors?: string[]
    
    /**
     * Form context (if in form)
     */
    form?: any
    
    /**
     * Component registry
     */
    registry?: ComponentRegistry
}

/**
 * Component registry
 */
export interface ComponentRegistry {
    /**
     * Register a component
     */
    registerComponent(entry: ComponentRegistryEntry): void
    
    /**
     * Get a component by name
     */
    getComponent(name: string): React.ComponentType<any> | undefined
    
    /**
     * Register a decorator
     */
    registerDecorator(entry: DecoratorRegistryEntry): void
    
    /**
     * Get a decorator by name
     */
    getDecorator(name: string): React.ComponentType<any> | undefined
    
    /**
     * List all registered components
     */
    listComponents(): string[]
}

