/**
 * Field Implementation
 * 
 * Represents a field in a collection with validation and type handling.
 */

import { FieldOptions, IField } from './types'

export class Field implements IField {
    constructor(public options: FieldOptions) {}

    /**
     * Check if this is a relation field
     */
    isRelationField(): boolean {
        const relationTypes: string[] = ['relation', 'belongsTo', 'hasMany', 'belongsToMany', 'hasOne']
        return relationTypes.includes(this.options.type)
    }

    /**
     * Get the target collection name (for relations)
     */
    getTargetCollection(): string | undefined {
        if (this.isRelationField()) {
            return this.options.target
        }
        return undefined
    }

    /**
     * Validate a value for this field
     */
    validate(value: any): { valid: boolean; error?: string } {
        // Check required
        if (this.options.required && (value === null || value === undefined || value === '')) {
            return {
                valid: false,
                error: `Field ${this.options.name} is required`,
            }
        }

        // Skip validation if value is null/undefined and not required
        if (value === null || value === undefined) {
            return { valid: true }
        }

        // Type validation
        const typeValidation = this.validateType(value)
        if (!typeValidation.valid) {
            return typeValidation
        }

        // Custom validation rules
        if (this.options.validation) {
            const customValidation = this.validateCustomRules(value)
            if (!customValidation.valid) {
                return customValidation
            }
        }

        return { valid: true }
    }

    /**
     * Validate value type
     */
    private validateType(value: any): { valid: boolean; error?: string } {
        switch (this.options.type) {
            case 'string':
            case 'text':
                if (typeof value !== 'string') {
                    return { valid: false, error: `Expected string, got ${typeof value}` }
                }
                break

            case 'number':
            case 'integer':
            case 'float':
                if (typeof value !== 'number' || isNaN(value)) {
                    return { valid: false, error: `Expected number, got ${typeof value}` }
                }
                if (this.options.type === 'integer' && !Number.isInteger(value)) {
                    return { valid: false, error: 'Expected integer' }
                }
                break

            case 'boolean':
                if (typeof value !== 'boolean') {
                    return { valid: false, error: `Expected boolean, got ${typeof value}` }
                }
                break

            case 'date':
            case 'datetime':
                if (!(value instanceof Date) && typeof value !== 'string') {
                    return { valid: false, error: 'Expected date or date string' }
                }
                break

            case 'json':
            case 'jsonb':
                // JSON can be object, array, or string
                if (typeof value !== 'object' && typeof value !== 'string' && !Array.isArray(value)) {
                    return { valid: false, error: 'Expected JSON object, array, or string' }
                }
                break

            case 'array':
                if (!Array.isArray(value)) {
                    return { valid: false, error: 'Expected array' }
                }
                // Validate array elements if elementType is specified
                if (this.options.elementType) {
                    for (const item of value) {
                        const elementField = new Field({
                            name: `${this.options.name}_element`,
                            type: this.options.elementType as any,
                        })
                        const elementValidation = elementField.validateType(item)
                        if (!elementValidation.valid) {
                            return {
                                valid: false,
                                error: `Array element validation failed: ${elementValidation.error}`,
                            }
                        }
                    }
                }
                break

            case 'createdOn':
            case 'lastModified':
                // Auto-timestamp fields - accept Date or string
                if (!(value instanceof Date) && typeof value !== 'string') {
                    return { valid: false, error: 'Expected date or date string' }
                }
                break

            case 'createdBy':
            case 'lastModifiedBy':
                // User tracking fields - accept string (user ID)
                if (typeof value !== 'string') {
                    return { valid: false, error: 'Expected string (user ID)' }
                }
                break

            case 'relation':
            case 'belongsTo':
            case 'hasMany':
            case 'belongsToMany':
            case 'hasOne':
                // Relations are validated separately
                break

            case 'linkRow':
                // Link row fields - accept array of IDs (many-to-many) or single ID (one-to-many)
                // Validation is handled by the link row handler
                break

            case 'formula':
                // Formula fields are computed - no validation needed for input
                // The formula itself is validated separately
                break

            default:
                // Unknown type, allow it
                break
        }

        return { valid: true }
    }

    /**
     * Validate custom validation rules
     */
    private validateCustomRules(value: any): { valid: boolean; error?: string } {
        const rules = this.options.validation
        if (!rules) {
            return { valid: true }
        }

        // Min/Max for numbers and strings
        if (rules.min !== undefined) {
            if (typeof value === 'number' && value < rules.min) {
                return {
                    valid: false,
                    error: rules.message || `Value must be at least ${rules.min}`,
                }
            }
            if (typeof value === 'string' && value.length < rules.min) {
                return {
                    valid: false,
                    error: rules.message || `Length must be at least ${rules.min}`,
                }
            }
        }

        if (rules.max !== undefined) {
            if (typeof value === 'number' && value > rules.max) {
                return {
                    valid: false,
                    error: rules.message || `Value must be at most ${rules.max}`,
                }
            }
            if (typeof value === 'string' && value.length > rules.max) {
                return {
                    valid: false,
                    error: rules.message || `Length must be at most ${rules.max}`,
                }
            }
        }

        // Pattern validation for strings
        if (rules.pattern && typeof value === 'string') {
            const regex = new RegExp(rules.pattern)
            if (!regex.test(value)) {
                return {
                    valid: false,
                    error: rules.message || 'Value does not match required pattern',
                }
            }
        }

        return { valid: true }
    }
}

