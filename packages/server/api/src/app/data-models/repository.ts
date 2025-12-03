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
import { FilterGroup, FilterCondition } from './filter-operators'
import { getCollectionTableName, createCollectionTable } from './dynamic-entity-factory'
import { FilterBuilder } from './filter-builder'
import { loadLinkRowRelations, LinkRowFieldOptions } from './link-row-handler'
import { applyAutoTimestamps, applyUserTracking } from './auto-fields'
import { evaluateFormula } from './formula-handler'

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

            // Build WHERE clause from filter or where
            const whereParts: string[] = []
            
            // Use advanced filter if provided, otherwise fall back to simple where
            if (options?.filter) {
                const filterBuilder = new FilterBuilder({
                    collection: this.collection,
                    tableName: this.tableName,
                    paramIndex,
                })
                const filterResult = filterBuilder.build(options.filter as FilterGroup | FilterCondition)
                if (filterResult.sql) {
                    whereParts.push(filterResult.sql.replace('WHERE ', ''))
                    params.push(...filterResult.params)
                    paramIndex += filterResult.params.length
                }
            } else if (options?.where && Object.keys(options.where).length > 0) {
                // Simple where (backward compatibility)
                const whereClauses: string[] = []
                for (const [key, value] of Object.entries(options.where)) {
                    whereClauses.push(`"${key}" = $${paramIndex}`)
                    params.push(value)
                    paramIndex++
                }
                whereParts.push(whereClauses.join(' AND '))
            }

            // Apply search (full-text search across text fields)
            if (options?.search) {
                const searchClauses: string[] = []
                for (const field of this.collection.getFields()) {
                    if (field.options.type === 'string' || field.options.type === 'text') {
                        searchClauses.push(`"${field.options.name}"::text ILIKE $${paramIndex}`)
                    }
                }
                if (searchClauses.length > 0) {
                    const searchValue = `%${options.search}%`
                    params.push(searchValue)
                    paramIndex++
                    whereParts.push(`(${searchClauses.join(' OR ')})`)
                }
            }

            // Combine all WHERE conditions
            if (whereParts.length > 0) {
                sql += ` WHERE ${whereParts.join(' AND ')}`
            }

            // Note: We don't use SQL GROUP BY here because we want to show all records
            // grouped visually. Instead, we'll group records in memory after fetching.
            // SQL GROUP BY would require aggregations and wouldn't return individual records.

            // Apply order
            if (options?.order) {
                const orderClauses: string[] = []
                if (Array.isArray(options.order)) {
                    // New format: array of SortOption
                    for (const sort of options.order) {
                        orderClauses.push(`"${sort.field}" ${sort.direction}`)
                    }
                } else {
                    // Old format: object (backward compatibility)
                    for (const [key, direction] of Object.entries(options.order)) {
                        orderClauses.push(`"${key}" ${direction}`)
                    }
                }
                if (orderClauses.length > 0) {
                    sql += ` ORDER BY ${orderClauses.join(', ')}`
                }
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
            
            // Load link row relationships
            await this.loadLinkRowRelations(records, queryRunner)
            
            // Calculate aggregations if requested
            let aggregations: Record<string, any> | undefined = undefined
            if (options?.aggregations && options.aggregations.length > 0) {
                aggregations = await this.calculateAggregations(records, options.aggregations, queryRunner)
            }
            
            // Group records if groupBy is specified
            if (options?.groupBy) {
                const groupedRecords = this.groupRecords(records, options.groupBy)
                // If aggregations are requested with grouping, calculate per-group aggregations
                if (aggregations && options.aggregations) {
                    return this.addGroupAggregations(groupedRecords, options.aggregations, options.groupBy)
                }
                return groupedRecords
            }
            
            // Attach aggregations to result if calculated
            if (aggregations) {
                // Return records with aggregations metadata
                return {
                    records,
                    aggregations,
                } as any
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

            // Build WHERE clause (same logic as find)
            const whereParts: string[] = []
            
            if (options?.filter) {
                const filterBuilder = new FilterBuilder({
                    collection: this.collection,
                    tableName: this.tableName,
                    paramIndex,
                })
                const filterResult = filterBuilder.build(options.filter as FilterGroup | FilterCondition)
                if (filterResult.sql) {
                    whereParts.push(filterResult.sql.replace('WHERE ', ''))
                    params.push(...filterResult.params)
                    paramIndex += filterResult.params.length
                }
            } else if (options?.where && Object.keys(options.where).length > 0) {
                const whereClauses: string[] = []
                for (const [key, value] of Object.entries(options.where)) {
                    whereClauses.push(`"${key}" = $${paramIndex}`)
                    params.push(value)
                    paramIndex++
                }
                whereParts.push(whereClauses.join(' AND '))
            }

            // Apply search
            if (options?.search) {
                const searchClauses: string[] = []
                for (const field of this.collection.getFields()) {
                    if (field.options.type === 'string' || field.options.type === 'text') {
                        searchClauses.push(`"${field.options.name}"::text ILIKE $${paramIndex}`)
                    }
                }
                if (searchClauses.length > 0) {
                    const searchValue = `%${options.search}%`
                    params.push(searchValue)
                    paramIndex++
                    whereParts.push(`(${searchClauses.join(' OR ')})`)
                }
            }

            if (whereParts.length > 0) {
                sql += ` WHERE ${whereParts.join(' AND ')}`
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
    async create(values: Record<string, any>, userId?: string | null): Promise<any> {
        await this.ensureTable()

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

        // Apply auto-timestamps
        applyAutoTimestamps(record, this.collection, false)

        // Apply user tracking
        applyUserTracking(record, this.collection, userId || null, false)

        // Add timestamps if enabled (backward compatibility)
        if (this.collection.options.timestamps !== false) {
            const now = new Date()
            record.created = record.created || now
            record.updated = now
        }

        // Validate record after auto-fields are applied
        const validation = this.collection.validateRecord(record)
        if (!validation.valid) {
            throw new Error(`Validation failed: ${JSON.stringify(validation.errors)}`)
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
    async update(filter: Record<string, any>, values: Record<string, any>, userId?: string | null): Promise<void> {
        await this.ensureTable()

        // Get existing records to merge with
        const existingRecords = await this.find({ where: filter })
        if (existingRecords.length === 0) {
            return // No records to update
        }

        // Apply auto-timestamps and user tracking to each record
        const updatedRecords = existingRecords.map(record => {
            const updated = { ...record, ...values }
            
            // Apply auto-timestamps (only lastModified will be set)
            applyAutoTimestamps(updated, this.collection, true)
            
            // Apply user tracking (only lastModifiedBy will be set)
            applyUserTracking(updated, this.collection, userId || null, true)
            
            // Validate
            const validation = this.collection.validateRecord(updated)
            if (!validation.valid) {
                throw new Error(`Validation failed: ${JSON.stringify(validation.errors)}`)
            }
            
            return updated
        })

        // Update timestamp (backward compatibility)
        if (this.collection.options.timestamps !== false) {
            values.updated = new Date()
        }

        // Merge auto-field values into update values
        for (const updatedRecord of updatedRecords) {
            for (const field of this.collection.getFields()) {
                const fieldName = field.options.name
                if (field.options.type === 'lastModified' || field.options.type === 'lastModifiedBy') {
                    values[fieldName] = updatedRecord[fieldName]
                }
            }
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
     * Converts JSON strings back to objects/arrays and evaluates formulas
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
            
            // Evaluate formula fields
            if (field.options.type === 'formula' && field.options.formula) {
                try {
                    parsed[field.options.name] = evaluateFormula(
                        field.options.formula,
                        parsed,
                        this.collection
                    )
                } catch (error) {
                    console.error('Error evaluating formula:', error, { field: field.options.name })
                    parsed[field.options.name] = null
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

    /**
     * Load link row relationships for records
     */
    private async loadLinkRowRelations(
        records: any[],
        queryRunner: QueryRunner
    ): Promise<void> {
        if (!this.collectionManager || records.length === 0) {
            return
        }

        const platformId = (this.collection.options as any).platformId
        if (!platformId) {
            return
        }

        // Find all link row fields in this collection
        for (const field of this.collection.getFields()) {
            if (field.options.type === 'linkRow') {
                const linkRowOptions = field.options as LinkRowFieldOptions
                const targetCollectionName = linkRowOptions.targetCollection || linkRowOptions.target
                
                if (!targetCollectionName) {
                    continue
                }

                const targetCollection = this.collectionManager.getCollection(
                    targetCollectionName,
                    platformId
                )
                if (!targetCollection) {
                    continue
                }

                await loadLinkRowRelations(
                    records,
                    field.options.name,
                    this.collection,
                    targetCollection,
                    linkRowOptions,
                    queryRunner
                )
            }
        }
    }

    /**
     * Group records by specified field(s)
     * Returns records organized in a grouped structure
     */
    private groupRecords(records: any[], groupBy: string | string[]): any[] {
        const groupByFields = Array.isArray(groupBy) ? groupBy : [groupBy]
        
        // Validate all group fields exist
        for (const fieldName of groupByFields) {
            const field = this.collection.getField(fieldName)
            if (!field) {
                throw new Error(`Field "${fieldName}" not found in collection for grouping`)
            }
        }
        
        // Create a nested map structure for grouping
        const groupMap = new Map<string, any>()
        
        for (const record of records) {
            // Get the group key(s) for this record
            const groupKeys: string[] = []
            for (const fieldName of groupByFields) {
                const value = record[fieldName]
                // Convert value to string for grouping (null/undefined becomes "null")
                const key = value === null || value === undefined ? 'null' : String(value)
                groupKeys.push(key)
            }
            
            // Create nested structure
            let currentMap = groupMap
            for (let i = 0; i < groupKeys.length; i++) {
                const key = groupKeys[i]
                const isLast = i === groupKeys.length - 1
                
                if (!currentMap.has(key)) {
                    if (isLast) {
                        // Last level: store records array
                        currentMap.set(key, {
                            groupKey: key,
                            groupValue: record[groupByFields[i]],
                            records: [],
                        })
                    } else {
                        // Intermediate level: create nested map
                        currentMap.set(key, new Map())
                    }
                }
                
                if (isLast) {
                    // Add record to the group
                    const group = currentMap.get(key)
                    group.records.push(record)
                } else {
                    // Navigate to next level
                    currentMap = currentMap.get(key)
                }
            }
        }
        
        // Convert nested maps to arrays recursively
        const convertToArray = (map: Map<string, any>): any[] => {
            const result: any[] = []
            for (const [key, value] of map.entries()) {
                if (value instanceof Map) {
                    result.push({
                        groupKey: key,
                        groups: convertToArray(value),
                    })
                } else {
                    // Leaf node with records
                    result.push(value)
                }
            }
            return result
        }
        
        return convertToArray(groupMap)
    }

    /**
     * Calculate aggregations for records
     */
    private async calculateAggregations(
        records: any[],
        aggregationOptions: Array<{ field: string; type: string; alias?: string }>,
        queryRunner: QueryRunner
    ): Promise<Record<string, any>> {
        const results: Record<string, any> = {}
        
        for (const agg of aggregationOptions) {
            const field = this.collection.getField(agg.field)
            if (!field) {
                continue // Skip invalid fields
            }
            
            const alias = agg.alias || `${agg.type}_${agg.field}`
            const fieldName = field.options.name
            
            // Filter out null/undefined values for aggregation
            const values = records
                .map(r => r[fieldName])
                .filter(v => v !== null && v !== undefined)
            
            if (values.length === 0) {
                results[alias] = null
                continue
            }
            
            switch (agg.type) {
                case 'count':
                    results[alias] = records.length
                    break
                case 'sum':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float') {
                        results[alias] = values.reduce((sum: number, val: any) => sum + Number(val), 0)
                    } else {
                        results[alias] = null
                    }
                    break
                case 'avg':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float') {
                        const sum = values.reduce((sum: number, val: any) => sum + Number(val), 0)
                        results[alias] = sum / values.length
                    } else {
                        results[alias] = null
                    }
                    break
                case 'min':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float' || field.options.type === 'date' || field.options.type === 'datetime') {
                        results[alias] = values.reduce((min: any, val: any) => {
                            const numVal = field.options.type === 'date' || field.options.type === 'datetime' 
                                ? new Date(val).getTime() 
                                : Number(val)
                            return numVal < min ? numVal : min
                        }, field.options.type === 'date' || field.options.type === 'datetime' ? Infinity : values[0])
                    } else {
                        results[alias] = null
                    }
                    break
                case 'max':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float' || field.options.type === 'date' || field.options.type === 'datetime') {
                        results[alias] = values.reduce((max: any, val: any) => {
                            const numVal = field.options.type === 'date' || field.options.type === 'datetime' 
                                ? new Date(val).getTime() 
                                : Number(val)
                            return numVal > max ? numVal : max
                        }, field.options.type === 'date' || field.options.type === 'datetime' ? -Infinity : values[0])
                    } else {
                        results[alias] = null
                    }
                    break
                default:
                    results[alias] = null
            }
        }
        
        return results
    }

    /**
     * Add aggregations to grouped records
     */
    private addGroupAggregations(
        groupedRecords: any[],
        aggregationOptions: Array<{ field: string; type: string; alias?: string }>,
        groupBy: string | string[]
    ): any[] {
        // Recursively add aggregations to groups
        const processGroup = (group: any): any => {
            if (group.records) {
                // This is a leaf group with records
                const aggregations = this.calculateAggregationsSync(group.records, aggregationOptions)
                return {
                    ...group,
                    aggregations,
                }
            } else if (group.groups) {
                // This is a nested group
                return {
                    ...group,
                    groups: group.groups.map((g: any) => processGroup(g)),
                }
            }
            return group
        }
        
        return groupedRecords.map(processGroup)
    }

    /**
     * Calculate aggregations synchronously (for grouped records)
     */
    private calculateAggregationsSync(
        records: any[],
        aggregationOptions: Array<{ field: string; type: string; alias?: string }>
    ): Record<string, any> {
        const results: Record<string, any> = {}
        
        for (const agg of aggregationOptions) {
            const field = this.collection.getField(agg.field)
            if (!field) {
                continue
            }
            
            const alias = agg.alias || `${agg.type}_${agg.field}`
            const fieldName = field.options.name
            
            const values = records
                .map(r => r[fieldName])
                .filter(v => v !== null && v !== undefined)
            
            if (values.length === 0) {
                results[alias] = null
                continue
            }
            
            switch (agg.type) {
                case 'count':
                    results[alias] = records.length
                    break
                case 'sum':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float') {
                        results[alias] = values.reduce((sum: number, val: any) => sum + Number(val), 0)
                    } else {
                        results[alias] = null
                    }
                    break
                case 'avg':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float') {
                        const sum = values.reduce((sum: number, val: any) => sum + Number(val), 0)
                        results[alias] = sum / values.length
                    } else {
                        results[alias] = null
                    }
                    break
                case 'min':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float' || field.options.type === 'date' || field.options.type === 'datetime') {
                        results[alias] = values.reduce((min: any, val: any) => {
                            const numVal = field.options.type === 'date' || field.options.type === 'datetime' 
                                ? new Date(val).getTime() 
                                : Number(val)
                            return numVal < min ? numVal : min
                        }, field.options.type === 'date' || field.options.type === 'datetime' ? Infinity : values[0])
                    } else {
                        results[alias] = null
                    }
                    break
                case 'max':
                    if (field.options.type === 'number' || field.options.type === 'integer' || field.options.type === 'float' || field.options.type === 'date' || field.options.type === 'datetime') {
                        results[alias] = values.reduce((max: any, val: any) => {
                            const numVal = field.options.type === 'date' || field.options.type === 'datetime' 
                                ? new Date(val).getTime() 
                                : Number(val)
                            return numVal > max ? numVal : max
                        }, field.options.type === 'date' || field.options.type === 'datetime' ? -Infinity : values[0])
                    } else {
                        results[alias] = null
                    }
                    break
                default:
                    results[alias] = null
            }
        }
        
        return results
    }
}

