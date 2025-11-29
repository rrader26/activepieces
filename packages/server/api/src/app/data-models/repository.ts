/**
 * Repository Implementation
 * 
 * Provides data access layer for collections using TypeORM.
 * Uses dynamic table creation and raw queries for flexibility.
 */

import { DataSource, QueryRunner } from 'typeorm'
import { apId } from '@activepieces/shared'
import { databaseConnection } from '../database/database-connection'
import { ICollection, IRepository, FindOptions, FindOneOptions, ICollectionManager } from './types'
import { getCollectionTableName, createCollectionTable } from './dynamic-entity-factory'

/**
 * TypeORM-based repository for dynamic collections
 * Uses raw queries to work with dynamically created tables
 */
export class CollectionRepository implements IRepository {
    private dataSource: DataSource
    private tableName: string
    private tableInitialized: boolean = false
    private collectionManager?: ICollectionManager
    private lastSyncHash: string = ''

    constructor(public collection: ICollection, collectionManager?: ICollectionManager) {
        this.dataSource = databaseConnection()
        this.tableName = getCollectionTableName(collection)
        this.collectionManager = collectionManager
    }

    /**
     * Generate a hash of the collection fields to detect changes
     */
    private getCollectionHash(): string {
        const fields = this.collection.getFields()
            .map(f => `${f.options.name}:${f.options.type}:${f.options.required}`)
            .sort()
            .join('|')
        return fields
    }

    /**
     * Ensure table exists and is synced with collection definition
     */
    private async ensureTable(): Promise<void> {
        const currentHash = this.getCollectionHash()
        
        // Always create/sync table - this handles new tables and schema changes
        await createCollectionTable(this.collection)
        
        // Update hash after sync
        this.lastSyncHash = currentHash
        this.tableInitialized = true
    }

    /**
     * Find multiple records
     */
    async find(options?: FindOptions): Promise<any[]> {
        await this.ensureTable()

        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            let sql = `SELECT * FROM "${this.tableName}"`
            const params: any[] = []
            let paramIndex = 1

            // Apply where filter
            if (options?.where && Object.keys(options.where).length > 0) {
                const whereClauses: string[] = []
                for (const [key, value] of Object.entries(options.where)) {
                    whereClauses.push(`"${key}" = $${paramIndex}`)
                    params.push(value)
                    paramIndex++
                }
                sql += ` WHERE ${whereClauses.join(' AND ')}`
            }

            // Apply order
            if (options?.order && Object.keys(options.order).length > 0) {
                const orderClauses: string[] = []
                for (const [key, direction] of Object.entries(options.order)) {
                    orderClauses.push(`"${key}" ${direction}`)
                }
                sql += ` ORDER BY ${orderClauses.join(', ')}`
            }

            // Apply limit and offset
            if (options?.limit) {
                sql += ` LIMIT $${paramIndex}`
                params.push(options.limit)
                paramIndex++
            }
            if (options?.offset) {
                sql += ` OFFSET $${paramIndex}`
                params.push(options.offset)
                paramIndex++
            }

            const results = await queryRunner.query(sql, params)
            
            // Parse JSON fields
            const records = results.map((record: Record<string, any>) => this.parseRecord(record))
            
            // Load relations if specified
            if (options?.relations && options.relations.length > 0) {
                await this.loadRelations(records, options.relations, queryRunner)
            }
            
            return records
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Find one record
     */
    async findOne(options?: FindOneOptions): Promise<any | null> {
        await this.ensureTable()

        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            let sql = `SELECT * FROM "${this.tableName}"`
            const params: any[] = []
            let paramIndex = 1

            // Apply where filter
            if (options?.where && Object.keys(options.where).length > 0) {
                const whereClauses: string[] = []
                for (const [key, value] of Object.entries(options.where)) {
                    whereClauses.push(`"${key}" = $${paramIndex}`)
                    params.push(value)
                    paramIndex++
                }
                sql += ` WHERE ${whereClauses.join(' AND ')}`
            }

            // Apply order
            if (options?.order && Object.keys(options.order).length > 0) {
                const orderClauses: string[] = []
                for (const [key, direction] of Object.entries(options.order)) {
                    orderClauses.push(`"${key}" ${direction}`)
                }
                sql += ` ORDER BY ${orderClauses.join(', ')}`
            }

            sql += ` LIMIT 1`

            const results = await queryRunner.query(sql, params)
            return results.length > 0 ? this.parseRecord(results[0]) : null
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Count records
     */
    async count(options?: FindOptions): Promise<number> {
        await this.ensureTable()

        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            let sql = `SELECT COUNT(*) as count FROM "${this.tableName}"`
            const params: any[] = []
            let paramIndex = 1

            // Apply where filter
            if (options?.where && Object.keys(options.where).length > 0) {
                const whereClauses: string[] = []
                for (const [key, value] of Object.entries(options.where)) {
                    whereClauses.push(`"${key}" = $${paramIndex}`)
                    params.push(value)
                    paramIndex++
                }
                sql += ` WHERE ${whereClauses.join(' AND ')}`
            }

            const result = await queryRunner.query(sql, params)
            return parseInt(result[0]?.count || '0', 10)
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Find and count
     */
    async findAndCount(options?: FindOptions): Promise<[any[], number]> {
        const [records, total] = await Promise.all([
            this.find(options),
            this.count(options),
        ])
        return [records, total]
    }

    /**
     * Create a record
     */
    async create(values: Record<string, any>): Promise<any> {
        await this.ensureTable()

        // Validate record
        const validation = this.collection.validateRecord(values)
        if (!validation.valid) {
            throw new Error(`Validation failed: ${JSON.stringify(validation.errors)}`)
        }

        // Apply defaults
        const record: Record<string, any> = { ...values }
        for (const field of this.collection.getFields()) {
            if (record[field.options.name] === undefined && field.options.defaultValue !== undefined) {
                record[field.options.name] = field.options.defaultValue
            }
        }

        // Generate ID if needed
        if (!record.id) {
            record.id = this.generateId()
        }

        // Add timestamps if enabled
        if (this.collection.options.timestamps !== false) {
            const now = new Date()
            record.created = record.created || now
            record.updated = now
        }

        // Serialize JSON fields
        const serializedRecord = this.serializeRecord(record)

        // Insert into database
        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            const columns = Object.keys(serializedRecord)
            const values = Object.values(serializedRecord)
            const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ')
            
            const insertSQL = `
                INSERT INTO "${this.tableName}" (${columns.map(c => `"${c}"`).join(', ')})
                VALUES (${placeholders})
                RETURNING *
            `
            
            const result = await queryRunner.query(insertSQL, values)
            return this.parseRecord(result[0])
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Update records
     */
    async update(filter: Record<string, any>, values: Record<string, any>): Promise<void> {
        await this.ensureTable()

        // Validate updated values (get a sample record first to validate against)
        const sampleRecord = await this.findOne({ where: filter })
        if (sampleRecord) {
            const updatedRecord = { ...sampleRecord, ...values }
            const validation = this.collection.validateRecord(updatedRecord)
            if (!validation.valid) {
                throw new Error(`Validation failed: ${JSON.stringify(validation.errors)}`)
            }
        }

        // Update timestamp
        if (this.collection.options.timestamps !== false) {
            values.updated = new Date()
        }

        // Serialize JSON fields
        const serializedValues = this.serializeRecord(values)

        // Build UPDATE query
        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            const setClauses: string[] = []
            const setValues: any[] = []
            let paramIndex = 1

            for (const [key, value] of Object.entries(serializedValues)) {
                setClauses.push(`"${key}" = $${paramIndex}`)
                setValues.push(value)
                paramIndex++
            }

            const whereClauses: string[] = []
            for (const [key, value] of Object.entries(filter)) {
                whereClauses.push(`"${key}" = $${paramIndex}`)
                setValues.push(value)
                paramIndex++
            }

            const updateSQL = `
                UPDATE "${this.tableName}"
                SET ${setClauses.join(', ')}
                WHERE ${whereClauses.join(' AND ')}
            `

            await queryRunner.query(updateSQL, setValues)
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Delete records
     */
    async destroy(filter: Record<string, any>): Promise<void> {
        await this.ensureTable()

        const queryRunner = this.dataSource.createQueryRunner()
        
        try {
            const whereClauses: string[] = []
            const values: any[] = []
            let paramIndex = 1

            for (const [key, value] of Object.entries(filter)) {
                whereClauses.push(`"${key}" = $${paramIndex}`)
                values.push(value)
                paramIndex++
            }

            const deleteSQL = `
                DELETE FROM "${this.tableName}"
                WHERE ${whereClauses.join(' AND ')}
            `

            await queryRunner.query(deleteSQL, values)
        } finally {
            await queryRunner.release()
        }
    }

    /**
     * Generate a simple ID
     * Uses apId() from @activepieces/shared for consistency (21 characters)
     */
    private generateId(): string {
        return apId()
    }

    /**
     * Serialize record for database storage
     * Converts arrays and objects to JSON strings
     */
    private serializeRecord(record: Record<string, any>): Record<string, any> {
        const serialized: Record<string, any> = { ...record }

        for (const field of this.collection.getFields()) {
            const value = serialized[field.options.name]
            
            // Serialize JSON/array fields
            if (field.options.type === 'json' || field.options.type === 'jsonb' || field.options.type === 'array') {
                if (value !== undefined && value !== null) {
                    serialized[field.options.name] = JSON.stringify(value)
                }
            }
        }

        return serialized
    }

    /**
     * Parse record from database
     * Converts JSON strings back to objects/arrays
     */
    private parseRecord(record: Record<string, any>): Record<string, any> {
        const parsed: Record<string, any> = { ...record }

        for (const field of this.collection.getFields()) {
            const value = parsed[field.options.name]
            
            // Parse JSON/array fields
            if (field.options.type === 'json' || field.options.type === 'jsonb' || field.options.type === 'array') {
                if (typeof value === 'string') {
                    try {
                        parsed[field.options.name] = JSON.parse(value)
                    } catch (e) {
                        // If parsing fails, keep original value
                    }
                }
            }
        }

        return parsed
    }

    /**
     * Load related data for records based on relation fields
     */
    private async loadRelations(
        records: any[],
        relationNames: string[],
        queryRunner: QueryRunner
    ): Promise<void> {
        if (!this.collectionManager || records.length === 0) {
            return
        }

        // Get platformId from collection (stored in options)
        const platformId = (this.collection.options as any).platformId
        if (!platformId) {
            return
        }

        for (const relationName of relationNames) {
            const relationField = this.collection.getField(relationName)
            if (!relationField || !relationField.isRelationField()) {
                continue
            }

            const targetCollectionName = relationField.getTargetCollection()
            if (!targetCollectionName) {
                continue
            }

            const targetCollection = this.collectionManager.getCollection(targetCollectionName, platformId)
            if (!targetCollection) {
                continue
            }

            const relationType = relationField.options.type
            const foreignKey = relationField.options.foreignKey || `${relationName}Id`
            const targetKey = relationField.options.sourceKey || 'id'

            if (relationType === 'belongsTo' || relationType === 'hasOne') {
                // Load single related record
                const foreignKeyValues = records
                    .map(r => r[foreignKey])
                    .filter((v): v is string => v !== null && v !== undefined)

                if (foreignKeyValues.length === 0) {
                    continue
                }

                const targetTableName = getCollectionTableName(targetCollection)
                const placeholders = foreignKeyValues.map((_, i) => `$${i + 1}`).join(', ')
                const sql = `SELECT * FROM "${targetTableName}" WHERE "${targetKey}" IN (${placeholders})`
                const relatedRecords = await queryRunner.query(sql, foreignKeyValues)

                // Map related records to parent records
                const relatedMap = new Map(relatedRecords.map((r: any) => [r[targetKey], r]))
                for (const record of records) {
                    if (record[foreignKey]) {
                        record[relationName] = relatedMap.get(record[foreignKey]) || null
                    }
                }
            } else if (relationType === 'hasMany') {
                // Load multiple related records
                const sourceKey = relationField.options.sourceKey || 'id'
                const sourceKeyValues = records
                    .map(r => r[sourceKey])
                    .filter((v): v is string => v !== null && v !== undefined)

                if (sourceKeyValues.length === 0) {
                    continue
                }

                const targetTableName = getCollectionTableName(targetCollection)
                const placeholders = sourceKeyValues.map((_, i) => `$${i + 1}`).join(', ')
                const sql = `SELECT * FROM "${targetTableName}" WHERE "${foreignKey}" IN (${placeholders})`
                const relatedRecords = await queryRunner.query(sql, sourceKeyValues)

                // Group related records by foreign key
                const relatedMap = new Map<string, any[]>()
                for (const relatedRecord of relatedRecords) {
                    const fkValue = relatedRecord[foreignKey]
                    if (!relatedMap.has(fkValue)) {
                        relatedMap.set(fkValue, [])
                    }
                    relatedMap.get(fkValue)!.push(relatedRecord)
                }

                // Attach related records to parent records
                for (const record of records) {
                    const sourceKeyValue = record[sourceKey]
                    record[relationName] = relatedMap.get(sourceKeyValue) || []
                }
            }
            // Note: belongsToMany would require a junction table - can be implemented later
        }
    }
}

