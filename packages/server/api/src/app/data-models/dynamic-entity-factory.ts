/**
 * Dynamic Entity Factory
 * 
 * Creates TypeORM EntitySchema dynamically from collection definitions.
 * This allows collections to have their own database tables.
 */

import { EntitySchema, DataSource } from 'typeorm'
import { ICollection, FieldType } from './types'
import { databaseConnection } from '../database/database-connection'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    JSON_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../database/database-common'

/**
 * Map field type to TypeORM column type
 */
function mapFieldTypeToTypeORM(fieldType: FieldType): string {
    switch (fieldType) {
        case 'string':
        case 'text':
            return 'varchar'
        case 'number':
        case 'integer':
            return 'integer'
        case 'float':
            return 'float'
        case 'boolean':
            return 'boolean'
        case 'date':
        case 'datetime':
        case 'createdOn':
        case 'lastModified':
            return TIMESTAMP_COLUMN_TYPE
        case 'json':
            return JSON_COLUMN_TYPE
        case 'jsonb':
            return JSONB_COLUMN_TYPE
        case 'array':
            return JSONB_COLUMN_TYPE // Store arrays as JSON
        case 'createdBy':
        case 'lastModifiedBy':
            return 'varchar' // Store user ID as string
        case 'formula':
            // Formula fields are computed - determine type from formulaType
            // For now, default to text. In production, you'd evaluate the formula type
            return 'varchar'
        default:
            return 'varchar' // Default to varchar for unknown types
    }
}

/**
 * Create EntitySchema for a collection
 */
export function createEntitySchemaForCollection(collection: ICollection): EntitySchema {
    const tableName = collection.options.tableName || collection.name
    const schema = collection.options.schema

    // Build columns from collection fields
    const columns: Record<string, any> = {
        ...BaseColumnSchemaPart,
    }

    // Add collection fields as columns
    for (const field of collection.getFields()) {
        const fieldOptions = field.options
        const columnType = mapFieldTypeToTypeORM(fieldOptions.type)

        columns[fieldOptions.name] = {
            type: columnType,
            nullable: !fieldOptions.required,
            default: fieldOptions.defaultValue,
            unique: fieldOptions.unique || false,
            primary: fieldOptions.primaryKey || false,
            generated: fieldOptions.autoIncrement ? 'increment' : false,
        }

        // Handle array fields - store as JSON
        if (fieldOptions.type === 'array') {
            columns[fieldOptions.name].type = JSONB_COLUMN_TYPE
        }
    }

    // Create EntitySchema
    const entitySchema = new EntitySchema({
        name: collection.name,
        tableName,
        schema,
        columns,
        indices: collection.options.indices || [],
    })

    return entitySchema
}

/**
 * Register a collection's entity with TypeORM DataSource
 */
export async function registerCollectionEntity(collection: ICollection): Promise<void> {
    const dataSource = databaseConnection()
    
    // Check if entity already registered
    const existingEntity = dataSource.entityMetadatas.find(
        meta => meta.name === collection.name
    )
    
    if (existingEntity) {
        // Entity already registered, skip
        return
    }

    // Create EntitySchema
    const entitySchema = createEntitySchemaForCollection(collection)

    // Add to DataSource entities
    // Note: TypeORM doesn't support adding entities at runtime easily
    // We'll need to use a different approach - either:
    // 1. Use raw queries (current approach in CollectionRepository)
    // 2. Use TypeORM's query builder with dynamic table names
    // 3. Pre-register all entities at startup
    
    // For now, we'll store the schema for reference
    // Actual data access will use raw queries or query builder
    ;(collection as any)._entitySchema = entitySchema
}

/**
 * Get table name for a collection
 */
export function getCollectionTableName(collection: ICollection): string {
    return collection.options.tableName || collection.name
}

/**
 * Check if collection table exists in database
 */
export async function collectionTableExists(collection: ICollection): Promise<boolean> {
    const dataSource = databaseConnection()
    const tableName = getCollectionTableName(collection)
    const schema = collection.options.schema

    try {
        const queryRunner = dataSource.createQueryRunner()
        const table = await queryRunner.getTable(tableName)
        await queryRunner.release()
        return !!table
    } catch (error) {
        return false
    }
}

/**
 * Sync table schema with collection definition (add missing columns)
 */
export async function syncCollectionTable(collection: ICollection): Promise<void> {
    const dataSource = databaseConnection()
    const tableName = getCollectionTableName(collection)
    const schema = collection.options.schema
    const schemaPrefix = schema ? `"${schema}".` : ''
    const isPostgres = dataSource.options.type === 'postgres'

    const queryRunner = dataSource.createQueryRunner()
    
    try {
        // Get existing columns
        let existingColumns: string[] = []
        if (isPostgres) {
            const columnQuery = `
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_schema = ${schema ? `'${schema}'` : 'current_schema()'} 
                AND table_name = '${tableName}'
            `
            const result = await queryRunner.query(columnQuery)
            existingColumns = result.map((row: any) => row.column_name)
        } else {
            // SQLite
            const tableInfo = await queryRunner.query(`PRAGMA table_info("${tableName}")`)
            existingColumns = tableInfo.map((row: any) => row.name)
        }

        // Get expected columns from collection
        const expectedColumns = new Set<string>(['id', 'created', 'updated'])
        collection.getFields().forEach(field => {
            // Skip link row fields - they use junction tables or foreign keys
            if (field.options.type === 'linkRow') {
                const linkRowOptions = field.options as any
                // For one-to-many, we create a foreign key column
                if (linkRowOptions.relationType === 'one-to-many') {
                    expectedColumns.add(`${field.options.name}_id`)
                }
                // For many-to-many, we don't create a column (uses junction table)
            } else {
                expectedColumns.add(field.options.name)
            }
        })

        // Add missing columns
        for (const field of collection.getFields()) {
            // Skip link row many-to-many fields (they use junction tables)
            if (field.options.type === 'linkRow') {
                const linkRowOptions = field.options as any
                if (linkRowOptions.relationType === 'many-to-many') {
                    continue // Junction table will be created separately
                }
                // For one-to-many, create foreign key column
                const foreignKeyColumn = `${field.options.name}_id`
                if (existingColumns.includes(foreignKeyColumn)) {
                    continue
                }
                const columnDef = `"${foreignKeyColumn}" varchar(21)`
                const alterSQL = `ALTER TABLE ${schemaPrefix}"${tableName}" ADD COLUMN ${columnDef}`
                await queryRunner.query(alterSQL)
                continue
            }

            const fieldName = field.options.name
            if (existingColumns.includes(fieldName)) {
                continue // Column already exists
            }

            const fieldOptions = field.options
            const columnType = mapFieldTypeToTypeORM(fieldOptions.type)
            const nullable = fieldOptions.required ? 'NOT NULL' : ''
            const defaultValue = fieldOptions.defaultValue !== undefined 
                ? `DEFAULT ${typeof fieldOptions.defaultValue === 'string' ? `'${fieldOptions.defaultValue}'` : fieldOptions.defaultValue}`
                : ''
            
            let columnDef = `"${fieldName}" ${columnType} ${nullable} ${defaultValue}`.trim()
            
            // Handle array fields
            if (fieldOptions.type === 'array') {
                const jsonType = isPostgres ? 'jsonb' : 'text'
                columnDef = `"${fieldName}" ${jsonType} ${nullable} ${defaultValue}`.trim()
            }
            
            // Handle JSON fields
            if (fieldOptions.type === 'json' || fieldOptions.type === 'jsonb') {
                const jsonType = isPostgres 
                    ? (fieldOptions.type === 'jsonb' ? 'jsonb' : 'json')
                    : 'text'
                columnDef = `"${fieldName}" ${jsonType} ${nullable} ${defaultValue}`.trim()
            }

            // Add column
            const alterSQL = `ALTER TABLE ${schemaPrefix}"${tableName}" ADD COLUMN ${columnDef}`
            await queryRunner.query(alterSQL)
        }
    } finally {
        await queryRunner.release()
    }
}

/**
 * Create table for collection if it doesn't exist
 * 
 * Note: This is a simplified version. In production, you'd want:
 * - Proper migration system
 * - Schema diff detection
 * - Field type changes
 * - Index management
 */
export async function createCollectionTable(collection: ICollection): Promise<void> {
    const dataSource = databaseConnection()
    const tableName = getCollectionTableName(collection)
    const schema = collection.options.schema

    // Check if table already exists
    const exists = await collectionTableExists(collection)
    if (exists) {
        // Table exists, sync missing columns
        await syncCollectionTable(collection)
        return
    }

    const queryRunner = dataSource.createQueryRunner()
    
    try {
        // Build CREATE TABLE SQL
        const columns: string[] = []
        const isPostgres = dataSource.options.type === 'postgres'
        
        // Add id column - apId() generates 21 character IDs
        columns.push(`"id" varchar(21) PRIMARY KEY NOT NULL`)
        
        // Add created/updated timestamps if enabled
        if (collection.options.timestamps !== false) {
            if (isPostgres) {
                columns.push(`"created" timestamp with time zone NOT NULL DEFAULT now()`)
                columns.push(`"updated" timestamp with time zone NOT NULL DEFAULT now()`)
            } else {
                columns.push(`"created" datetime NOT NULL DEFAULT (datetime('now'))`)
                columns.push(`"updated" datetime NOT NULL DEFAULT (datetime('now'))`)
            }
        }
        
        // Add collection fields
        for (const field of collection.getFields()) {
            const fieldOptions = field.options
            const columnType = mapFieldTypeToTypeORM(fieldOptions.type)
            const nullable = fieldOptions.required ? 'NOT NULL' : ''
            const defaultValue = fieldOptions.defaultValue !== undefined 
                ? `DEFAULT ${typeof fieldOptions.defaultValue === 'string' ? `'${fieldOptions.defaultValue}'` : fieldOptions.defaultValue}`
                : ''
            
            let columnDef = `"${fieldOptions.name}" ${columnType} ${nullable} ${defaultValue}`.trim()
            
            // Handle array fields
            if (fieldOptions.type === 'array') {
                const jsonType = isPostgres ? 'jsonb' : 'text'
                columnDef = `"${fieldOptions.name}" ${jsonType} ${nullable} ${defaultValue}`.trim()
            }
            
            // Handle JSON fields
            if (fieldOptions.type === 'json' || fieldOptions.type === 'jsonb') {
                const jsonType = isPostgres 
                    ? (fieldOptions.type === 'jsonb' ? 'jsonb' : 'json')
                    : 'text'
                columnDef = `"${fieldOptions.name}" ${jsonType} ${nullable} ${defaultValue}`.trim()
            }
            
            columns.push(columnDef)
        }
        
        // Build CREATE TABLE statement
        const schemaPrefix = schema ? `"${schema}".` : ''
        const createTableSQL = `
            CREATE TABLE ${schemaPrefix}"${tableName}" (
                ${columns.join(',\n                ')}
            )
        `
        
        await queryRunner.query(createTableSQL)
        
        // Create indexes if specified
        if (collection.options.indices) {
            for (const index of collection.options.indices) {
                const indexName = typeof index === 'string' 
                    ? index 
                    : index.name || `idx_${tableName}_${(index.columns as string[]).join('_')}`
                const indexColumns = typeof index === 'string'
                    ? index
                    : (index.columns as string[]).map(col => `"${col}"`).join(', ')
                
                await queryRunner.query(`
                    CREATE INDEX "${indexName}" ON "${tableName}" (${indexColumns})
                `)
            }
        }
        
    } finally {
        await queryRunner.release()
    }
}

