/**
 * Payload Resolver
 * 
 * Resolves payload mappings to actual values for flow execution.
 * Handles field references, record properties, static values, and expressions.
 */

import type { PayloadMapping } from '../editor/flow-payload-config'

export interface PayloadContext {
    formData?: Record<string, unknown>
    record?: Record<string, unknown>
    recordId?: string
    collection?: string
    [key: string]: unknown
}

/**
 * Resolve a single payload mapping to its value
 */
function resolveMappingValue(
    mapping: PayloadMapping,
    context: PayloadContext
): unknown {
    switch (mapping.source) {
        case 'field':
            // Get value from form data
            if (context.formData && mapping.value in context.formData) {
                return context.formData[mapping.value]
            }
            return null

        case 'record':
            // Get value from record
            if (context.record && mapping.value in context.record) {
                return context.record[mapping.value]
            }
            // Try recordId if value is 'id'
            if (mapping.value === 'id' && context.recordId) {
                return context.recordId
            }
            return null

        case 'static':
            // Return static value as-is (may need type conversion)
            return convertValue(mapping.value, mapping.type)

        case 'expression':
            // Evaluate expression (simple template replacement for now)
            return evaluateExpression(mapping.value, context)

        default:
            return null
    }
}

/**
 * Convert string value to appropriate type
 */
function convertValue(value: string, type?: string): unknown {
    if (!type) {
        // Try to infer type
        if (value === 'true' || value === 'false') {
            return value === 'true'
        }
        if (!isNaN(Number(value)) && value.trim() !== '') {
            return Number(value)
        }
        return value
    }

    switch (type.toLowerCase()) {
        case 'boolean':
            return value === 'true' || value === '1'
        case 'number':
        case 'integer':
            return Number(value)
        case 'string':
        default:
            return value
    }
}

/**
 * Evaluate simple template expressions
 * Supports {{ field }} and $variable syntax
 */
function evaluateExpression(expression: string, context: PayloadContext): unknown {
    let result = expression

    // Replace {{ field }} patterns
    result = result.replace(/\{\{\s*([^}]+)\s*\}\}/g, (match, path) => {
        const value = getNestedValue(context, path.trim())
        return value !== null && value !== undefined ? String(value) : ''
    })

    // Replace $variable patterns
    result = result.replace(/\$(\w+)/g, (match, varName) => {
        const value = context[varName]
        return value !== null && value !== undefined ? String(value) : ''
    })

    return result
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const parts = path.split('.')
    let current: unknown = obj

    for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
            current = (current as Record<string, unknown>)[part]
        } else {
            return null
        }
    }

    return current
}

/**
 * Resolve payload mappings to actual payload object
 */
export function resolvePayload(
    mappings: PayloadMapping[] | string | undefined,
    context: PayloadContext
): Record<string, unknown> {
    if (!mappings) {
        // Default payload based on context
        return {
            ...(context.formData || {}),
            ...(context.record || {}),
            recordId: context.recordId,
            collection: context.collection,
        }
    }

    if (typeof mappings === 'string') {
        try {
            const parsed = JSON.parse(mappings)
            if (Array.isArray(parsed)) {
                return resolveMappingsArray(parsed, context)
            } else if (typeof parsed === 'object') {
                // It's a JSON object, evaluate expressions in values
                const resolved: Record<string, unknown> = {}
                for (const [key, value] of Object.entries(parsed)) {
                    if (typeof value === 'string') {
                        resolved[key] = evaluateExpression(value, context)
                    } else {
                        resolved[key] = value
                    }
                }
                return resolved
            }
        } catch {
            // Invalid JSON, return default
            return {
                ...(context.formData || {}),
                ...(context.record || {}),
                recordId: context.recordId,
                collection: context.collection,
            }
        }
    }

    if (Array.isArray(mappings)) {
        return resolveMappingsArray(mappings, context)
    }

    return {}
}

/**
 * Resolve array of payload mappings
 */
function resolveMappingsArray(
    mappings: PayloadMapping[],
    context: PayloadContext
): Record<string, unknown> {
    const payload: Record<string, unknown> = {}

    for (const mapping of mappings) {
        if (!mapping.key) {
            continue // Skip mappings without keys
        }

        const value = resolveMappingValue(mapping, context)
        if (value !== null && value !== undefined) {
            payload[mapping.key] = value
        }
    }

    return payload
}

