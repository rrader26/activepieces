/**
 * Schema Renderer
 * 
 * Renders components from JSON schema definitions.
 */

import React from 'react'
import { ComponentSchema, SchemaComponentContext } from './types'
import { useComponentRegistry } from './component-registry'

export interface SchemaRendererProps {
    /**
     * Schema to render
     */
    schema: ComponentSchema
    
    /**
     * Field value
     */
    value?: any
    
    /**
     * onChange handler
     */
    onChange?: (value: any) => void
    
    /**
     * Field errors
     */
    errors?: string[]
    
    /**
     * Additional context
     */
    context?: Record<string, any>
    
    /**
     * Children to render (for container components)
     */
    children?: React.ReactNode
}

/**
 * Render a component from schema
 */
export function SchemaRenderer({
    schema,
    value,
    onChange,
    errors,
    context = {},
    children,
}: SchemaRendererProps): React.ReactElement | null {
    const registry = useComponentRegistry()
    
    // Skip if hidden
    if (schema['x-hidden']) {
        return null
    }
    
    // Get component (optional for container schemas)
    const componentName = schema['x-component']
    
    // If no component but has properties, render children only
    if (!componentName) {
        if (schema.properties) {
            // Container schema - render children
            return (
                <>
                    {Object.entries(schema.properties).map(([key, childSchema]) => (
                        <SchemaRenderer
                            key={key}
                            schema={childSchema}
                            value={value?.[key]}
                            onChange={(newValue) => {
                                onChange?.({ ...value, [key]: newValue })
                            }}
                            errors={errors}
                            context={context}
                        />
                    ))}
                </>
            ) as React.ReactElement
        }
        // Suppress warning for empty/placeholder schemas (common in design mode)
        if (Object.keys(schema).length === 0 || (Object.keys(schema).length === 1 && schema.type === 'object')) {
            return null
        }
        // Only warn for schemas that might be misconfigured
        if (process.env.NODE_ENV === 'development') {
            console.warn('Schema missing x-component and has no properties:', schema)
        }
        return null
    }
    
    const Component = registry.getComponent(componentName)
    if (!Component) {
        console.warn(`Component "${componentName}" not found in registry`)
        return null
    }
    
    // Build component props
    const componentProps: Record<string, any> = {
        ...schema['x-component-props'],
        ...context,
        value,
        onChange,
        errors,
        schema,
    }
    
    // Add name if it's a form field
    if (schema.name) {
        componentProps.name = schema.name
    }
    
    // Add default value
    if (schema.default !== undefined && value === undefined) {
        componentProps.value = schema.default
    }
    
    // Render component (with children if provided)
    let element = children 
        ? React.createElement(Component, componentProps, children)
        : React.createElement(Component, componentProps)
    
    // Apply decorator if specified
    if (schema['x-decorator']) {
        const Decorator = registry.getDecorator(schema['x-decorator'])
        if (Decorator) {
            const decoratorProps = {
                ...schema['x-decorator-props'],
                title: schema.title,
                description: schema.description,
                required: schema.required,
                errors: errors,
            }
            element = React.createElement(Decorator, decoratorProps, element)
        }
    }
    
    // Render child properties
    if (schema.properties) {
        const childElements: React.ReactElement[] = []
        
        for (const [key, childSchema] of Object.entries(schema.properties)) {
            childElements.push(
                <SchemaRenderer
                    key={key}
                    schema={childSchema}
                    value={value?.[key]}
                    onChange={(newValue) => {
                        onChange?.({ ...value, [key]: newValue })
                    }}
                    errors={errors}
                    context={context}
                />
            )
        }
        
        // If component supports children, pass them as an array
        if (React.isValidElement(element) && childElements.length > 0) {
            element = React.cloneElement(element, { children: childElements } as any)
        }
    }
    
    // Handle array items
    if (schema.items) {
        const items = Array.isArray(value) ? value : []
        const itemElements = items.map((item: any, index: number) => (
            <SchemaRenderer
                key={index}
                schema={schema.items!}
                value={item}
                onChange={(newValue) => {
                    const newItems = [...items]
                    newItems[index] = newValue
                    onChange?.(newItems)
                }}
                errors={errors}
                context={context}
            />
        ))
        
        if (React.isValidElement(element)) {
            element = React.cloneElement(element, { children: itemElements } as any)
        }
    }
    
    return element as React.ReactElement
}

/**
 * Render multiple schemas
 */
export function SchemaRendererList({
    schemas,
    values,
    onChange,
    errors,
    context = {},
}: {
    schemas: Record<string, ComponentSchema>
    values?: Record<string, any>
    onChange?: (name: string, value: any) => void
    errors?: Record<string, string[]>
    context?: Record<string, any>
}): React.ReactElement {
    return (
        <>
            {Object.entries(schemas).map(([key, schema]) => (
                <SchemaRenderer
                    key={key}
                    schema={schema}
                    value={values?.[key]}
                    onChange={(value) => onChange?.(key, value)}
                    errors={errors?.[key]}
                    context={context}
                />
            ))}
        </>
    )
}

