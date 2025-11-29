/**
 * Collection Implementation
 * 
 * Represents a collection (table) with fields and repository.
 */

import { CollectionOptions, ICollection, IField, IRepository, FieldOptions } from './types'
import { Field } from './field'

export class Collection implements ICollection {
    public fields: Map<string, IField> = new Map()
    public repository!: IRepository // Will be set by CollectionManager
    public options: CollectionOptions

    constructor(
        options: CollectionOptions,
        private collectionManager: any // ICollectionManager - avoiding circular dependency
    ) {
        this.options = { ...options }
        this.setFields(options.fields || [])
    }

    get name(): string {
        return this.options.name
    }

    /**
     * Get a field by name
     */
    getField(name: string): IField | undefined {
        return this.fields.get(name)
    }

    /**
     * Get all fields
     */
    getFields(): IField[] {
        return Array.from(this.fields.values())
    }

    /**
     * Add or update a field
     */
    setField(name: string, options: FieldOptions): IField {
        const field = new Field({ ...options, name })
        this.fields.set(name, field)
        return field
    }

    /**
     * Remove a field
     */
    removeField(name: string): void {
        this.fields.delete(name)
    }

    /**
     * Update collection options
     */
    updateOptions(options: Partial<CollectionOptions>): void {
        this.options = {
            ...this.options,
            ...options,
        }

        if (options.fields) {
            this.setFields(options.fields)
        }
    }

    /**
     * Set fields from options
     */
    private setFields(fields: FieldOptions[]): void {
        // Clear existing fields
        this.fields.clear()

        // Add new fields
        for (const fieldOptions of fields) {
            this.setField(fieldOptions.name, fieldOptions)
        }
    }

    /**
     * Validate a record against collection fields
     */
    validateRecord(record: Record<string, any>): { valid: boolean; errors: Record<string, string> } {
        const errors: Record<string, string> = {}

        for (const [fieldName, field] of this.fields.entries()) {
            const value = record[fieldName]
            const validation = field.validate(value)

            if (!validation.valid && validation.error) {
                errors[fieldName] = validation.error
            }
        }

        return {
            valid: Object.keys(errors).length === 0,
            errors,
        }
    }
}

