/**
 * Auto Fields
 * 
 * Handles automatic field population for timestamps and user tracking.
 * Similar to Baserow's Created On, Last Modified, Created By, Last Modified By fields.
 */

import { ICollection, IField } from './types'

export interface AutoFieldOptions {
    type: 'createdOn' | 'lastModified' | 'createdBy' | 'lastModifiedBy'
    fieldName: string
}

/**
 * Check if a field is an auto-timestamp field
 */
export function isAutoTimestampField(field: IField): boolean {
    const autoTypes = ['createdOn', 'lastModified']
    return autoTypes.includes(field.options.type as string)
}

/**
 * Check if a field is a user tracking field
 */
export function isUserTrackingField(field: IField): boolean {
    const userTypes = ['createdBy', 'lastModifiedBy']
    return userTypes.includes(field.options.type as string)
}

/**
 * Get auto-timestamp fields from a collection
 */
export function getAutoTimestampFields(collection: ICollection): IField[] {
    return collection.getFields().filter(isAutoTimestampField)
}

/**
 * Get user tracking fields from a collection
 */
export function getUserTrackingFields(collection: ICollection): IField[] {
    return collection.getFields().filter(isUserTrackingField)
}

/**
 * Apply auto-timestamp values to a record
 */
export function applyAutoTimestamps(
    record: Record<string, any>,
    collection: ICollection,
    isUpdate: boolean = false
): Record<string, any> {
    const autoFields = getAutoTimestampFields(collection)
    const now = new Date()

    for (const field of autoFields) {
        const fieldName = field.options.name

        if (field.options.type === 'createdOn') {
            // Only set on create, not update
            if (!isUpdate && record[fieldName] === undefined) {
                record[fieldName] = now
            }
        } else if (field.options.type === 'lastModified') {
            // Always set on both create and update
            record[fieldName] = now
        }
    }

    return record
}

/**
 * Apply user tracking values to a record
 */
export function applyUserTracking(
    record: Record<string, any>,
    collection: ICollection,
    userId: string | null,
    isUpdate: boolean = false
): Record<string, any> {
    const userFields = getUserTrackingFields(collection)

    for (const field of userFields) {
        const fieldName = field.options.name

        if (field.options.type === 'createdBy') {
            // Only set on create, not update
            if (!isUpdate && record[fieldName] === undefined && userId) {
                record[fieldName] = userId
            }
        } else if (field.options.type === 'lastModifiedBy') {
            // Always set on both create and update
            if (userId) {
                record[fieldName] = userId
            }
        }
    }

    return record
}

/**
 * Map auto field type to database field type
 */
export function mapAutoFieldTypeToFieldType(autoType: string): string {
    switch (autoType) {
        case 'createdOn':
        case 'lastModified':
            return 'datetime'
        case 'createdBy':
        case 'lastModifiedBy':
            return 'string' // Store user ID as string
        default:
            return 'string'
    }
}

