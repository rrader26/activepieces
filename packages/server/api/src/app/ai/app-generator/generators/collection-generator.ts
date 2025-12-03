import { FastifyBaseLogger } from 'fastify'
import { CollectionOptions, FieldOptions, FieldType } from '../../../data-models/types'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'

/**
 * Validates and normalizes a generated collection schema
 */
export class CollectionGenerator {
    private readonly validFieldTypes: FieldType[] = [
        'string',
        'text',
        'number',
        'integer',
        'float',
        'boolean',
        'date',
        'datetime',
        'json',
        'jsonb',
        'array',
        'relation',
        'belongsTo',
        'hasMany',
        'belongsToMany',
        'hasOne',
    ]

    constructor(private readonly log: FastifyBaseLogger) {}

    /**
     * Validate and normalize a generated collection
     */
    validateAndNormalize(collection: CollectionOptions): CollectionOptions {
        // Validate collection name
        if (!collection.name) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Collection name is required',
                },
            })
        }

        // Normalize collection name (lowercase, snake_case)
        const normalizedName = this.normalizeName(collection.name)
        if (normalizedName !== collection.name) {
            this.log.warn(
                { original: collection.name, normalized: normalizedName },
                '[CollectionGenerator] Normalized collection name',
            )
        }

        // Validate and normalize fields
        const normalizedFields = (collection.fields || []).map((field, index) => {
            return this.validateAndNormalizeField(field, index)
        })

        // Ensure at least one field
        if (normalizedFields.length === 0) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'Collection must have at least one field',
                },
            })
        }

        return {
            ...collection,
            name: normalizedName,
            fields: normalizedFields,
        }
    }

    /**
     * Validate and normalize a field
     */
    private validateAndNormalizeField(
        field: FieldOptions,
        index: number,
    ): FieldOptions {
        // Validate field name
        if (!field.name) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Field at index ${index} is missing a name`,
                },
            })
        }

        // Normalize field name
        const normalizedName = this.normalizeName(field.name)

        // Validate field type
        if (!field.type || !this.validFieldTypes.includes(field.type)) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Invalid field type "${field.type}" for field "${field.name}". Valid types: ${this.validFieldTypes.join(', ')}`,
                },
            })
        }

        // Validate array fields have elementType
        if (field.type === 'array' && !field.elementType) {
            this.log.warn(
                { fieldName: field.name },
                '[CollectionGenerator] Array field missing elementType, defaulting to string',
            )
            field.elementType = 'string'
        }

        // Validate relation fields have target
        if (
            ['relation', 'belongsTo', 'hasMany', 'belongsToMany', 'hasOne'].includes(
                field.type,
            ) &&
            !field.target
        ) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: `Relation field "${field.name}" must have a target collection name`,
                },
            })
        }

        // Set defaults
        const normalizedField: FieldOptions = {
            ...field,
            name: normalizedName,
            label: field.label || this.formatLabel(field.name),
            required: field.required ?? false,
        }

        return normalizedField
    }

    /**
     * Normalize a name to snake_case, lowercase, URL-safe
     */
    private normalizeName(name: string): string {
        return name
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '_') // Replace spaces with underscores
            .replace(/-+/g, '_') // Replace hyphens with underscores
            .replace(/_+/g, '_') // Replace multiple underscores with single
            .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
    }

    /**
     * Format a field name as a human-readable label
     */
    private formatLabel(name: string): string {
        return name
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
    }
}


