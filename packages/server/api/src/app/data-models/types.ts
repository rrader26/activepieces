/**
 * Data Model Abstraction Layer - Types
 * 
 * Core types and interfaces for the collection/field system.
 * Inspired by NocoBase but adapted for TypeORM and Activepieces.
 */

import { DataSource } from 'typeorm'
import type { FilterGroup, FilterCondition } from './filter-operators'

/**
 * Field type definitions
 */
export type FieldType =
    | 'string'
    | 'text'
    | 'number'
    | 'integer'
    | 'float'
    | 'boolean'
    | 'date'
    | 'datetime'
    | 'json'
    | 'jsonb'
    | 'array'
    | 'linkRow' // Link row field for relationships (like Baserow)
    | 'createdOn' // Auto-populated timestamp on creation
    | 'lastModified' // Auto-populated timestamp on create/update
    | 'createdBy' // Auto-populated user ID on creation
    | 'lastModifiedBy' // Auto-populated user ID on create/update
    | 'formula' // Calculated field with formula expression
    | 'relation'
    | 'belongsTo'
    | 'hasMany'
    | 'belongsToMany'
    | 'hasOne'

/**
 * Field options for defining a field in a collection
 */
export interface FieldOptions {
    name: string
    type: FieldType
    description?: string
    label?: string
    required?: boolean
    unique?: boolean
    defaultValue?: any
    primaryKey?: boolean
    autoIncrement?: boolean
    
    // For relation fields
    target?: string // Collection name
    foreignKey?: string
    sourceKey?: string
    
    // For linkRow fields (Baserow-style relationships)
    targetCollection?: string // Name of the target collection
    relationType?: 'one-to-many' | 'many-to-many' // Default: many-to-many
    createRelatedField?: boolean // Whether to create related field in target collection
    relatedFieldName?: string // Name of the related field (auto-generated if not provided)
    
    // For formula fields
    formula?: string // Formula expression (e.g., "field1 + field2")
    formulaType?: 'text' | 'number' | 'boolean' | 'date' // Result type of formula
    
    // For array fields
    elementType?: FieldType
    
    // UI schema (for future page builder)
    uiSchema?: Record<string, any>
    
    // Validation
    validation?: {
        min?: number
        max?: number
        pattern?: string
        message?: string
    }
    
    [key: string]: any
}

/**
 * Collection options for defining a collection
 */
export interface CollectionOptions {
    name: string
    label?: string
    description?: string
    fields: FieldOptions[]
    repository?: string
    filterTargetKey?: string | string[]
    
    // TypeORM specific
    tableName?: string
    schema?: string
    
    // Options
    timestamps?: boolean
    softDelete?: boolean
    
    [key: string]: any
}

/**
 * Field interface
 */
export interface IField {
    options: FieldOptions
    
    /**
     * Check if this is a relation field
     */
    isRelationField(): boolean
    
    /**
     * Get the target collection name (for relations)
     */
    getTargetCollection(): string | undefined
    
    /**
     * Validate a value for this field
     */
    validate(value: any): { valid: boolean; error?: string }
}

/**
 * Collection interface
 */
export interface ICollection {
    name: string
    options: CollectionOptions
    fields: Map<string, IField>
    repository: IRepository
    
    /**
     * Get a field by name
     */
    getField(name: string): IField | undefined
    
    /**
     * Get all fields
     */
    getFields(): IField[]
    
    /**
     * Add or update a field
     */
    setField(name: string, options: FieldOptions): IField
    
    /**
     * Remove a field
     */
    removeField(name: string): void
    
    /**
     * Update collection options
     */
    updateOptions(options: Partial<CollectionOptions>): void
    
    /**
     * Validate a record against collection fields
     */
    validateRecord(record: Record<string, any>): { valid: boolean; errors: Record<string, string> }
}

/**
 * Repository interface for data access
 */
export interface IRepository {
    collection: ICollection
    
    /**
     * Find multiple records
     */
    find(options?: FindOptions): Promise<any[]>
    
    /**
     * Find one record
     */
    findOne(options?: FindOneOptions): Promise<any | null>
    
    /**
     * Count records
     */
    count(options?: FindOptions): Promise<number>
    
    /**
     * Find and count
     */
    findAndCount(options?: FindOptions): Promise<[any[], number]>
    
    /**
     * Create a record
     */
    create(values: Record<string, any>): Promise<any>
    
    /**
     * Update records
     */
    update(filter: Record<string, any>, values: Record<string, any>): Promise<void>
    
    /**
     * Delete records
     */
    destroy(filter: Record<string, any>): Promise<void>
}

// Re-export filter types for convenience
export type { FilterCondition, FilterGroup } from './filter-operators'
export { FilterOperator } from './filter-operators'

/**
 * Aggregation type
 */
export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max'

/**
 * Aggregation option
 */
export interface AggregationOption {
    field: string
    type: AggregationType
    alias?: string // Optional alias for the aggregation result
}

/**
 * Find options for querying
 */
export interface FindOptions {
    where?: Record<string, any> // Simple where (for backward compatibility)
    filter?: FilterGroup | FilterCondition // Advanced filtering
    order?: Record<string, 'ASC' | 'DESC'> | SortOption[] // Sorting
    limit?: number
    offset?: number
    relations?: string[]
    search?: string // Full-text search
    groupBy?: string | string[] // Group by field(s)
    aggregations?: AggregationOption[] // Aggregations to calculate
}

/**
 * Sort option
 */
export interface SortOption {
    field: string
    direction: 'ASC' | 'DESC'
}

/**
 * Find one options
 */
export interface FindOneOptions extends FindOptions {
    // Additional options for findOne
}

/**
 * Collection Manager interface
 */
export interface ICollectionManager {
    dataSource: DataSource
    
    /**
     * Define a new collection
     */
    defineCollection(options: CollectionOptions, platformId: string): Promise<ICollection>
    
    /**
     * Extend an existing collection
     */
    extendCollection(name: string, options: Partial<CollectionOptions>, platformId: string): Promise<ICollection>
    
    /**
     * Update a field in a collection
     */
    updateField(collectionName: string, fieldName: string, fieldOptions: Partial<FieldOptions>, platformId: string): Promise<void>
    
    /**
     * Remove a field from a collection
     */
    removeField(collectionName: string, fieldName: string, platformId: string): Promise<void>
    
    /**
     * Get a collection by name for a platform
     */
    getCollection(name: string, platformId: string): ICollection | undefined
    
    /**
     * Get all collections for a platform
     */
    getCollections(platformId: string): ICollection[]
    
    /**
     * Check if collection exists for a platform
     */
    hasCollection(name: string, platformId: string): boolean
    
    /**
     * Remove a collection
     */
    removeCollection(name: string, platformId: string): Promise<void>
    
    /**
     * Get repository for a collection
     */
    getRepository(name: string, platformId: string): IRepository | undefined
    
    /**
     * Initialize - load collections from database for a platform
     */
    initialize(platformId: string): Promise<void>
    
    /**
     * Sync collections to database (create/update tables)
     */
    sync(): Promise<void>
}

/**
 * Merge options for extending collections
 */
export interface MergeOptions {
    [key: string]: any
}

