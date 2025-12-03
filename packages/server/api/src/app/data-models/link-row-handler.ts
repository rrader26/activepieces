/**
 * Link Row Handler
 * 
 * Handles link row field relationships between collections.
 * Supports one-to-many and many-to-many relationships.
 * Inspired by Baserow's LinkRowField implementation.
 */

import { DataSource, QueryRunner } from 'typeorm'
import { apId } from '@activepieces/shared'
import { databaseConnection } from '../database/database-connection'
import { ICollection, ICollectionManager, FieldOptions } from './types'
import { getCollectionTableName } from './dynamic-entity-factory'

export interface LinkRowFieldOptions extends FieldOptions {
    type: 'linkRow'
    targetCollection: string // Name of the target collection
    relationType?: 'one-to-many' | 'many-to-many' // Default: many-to-many
    createRelatedField?: boolean // Whether to create related field in target collection
    relatedFieldName?: string // Name of the related field (auto-generated if not provided)
}

/**
 * Get junction table name for many-to-many relationship
 */
export function getJunctionTableName(
    sourceCollection: string,
    targetCollection: string,
    fieldName: string
): string {
    // Sort collection names to ensure consistent table name
    const [first, second] = [sourceCollection, targetCollection].sort()
    return `link_${first}_${second}_${fieldName}`
}

/**
 * Create junction table for many-to-many relationship
 */
export async function createJunctionTable(
    sourceCollection: ICollection,
    targetCollection: ICollection,
    fieldName: string,
    relatedFieldName: string,
    queryRunner: QueryRunner
): Promise<void> {
    const junctionTableName = getJunctionTableName(
        sourceCollection.name,
        targetCollection.name,
        fieldName
    )
    const sourceTableName = getCollectionTableName(sourceCollection)
    const targetTableName = getCollectionTableName(targetCollection)

    // Check if junction table already exists
    const tableExists = await queryRunner.hasTable(junctionTableName)
    if (tableExists) {
        return // Table already exists
    }

    // Create junction table
    await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS "${junctionTableName}" (
            "id" varchar(21) PRIMARY KEY,
            "${sourceCollection.name}_id" varchar(21) NOT NULL,
            "${targetCollection.name}_id" varchar(21) NOT NULL,
            "created" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE("${sourceCollection.name}_id", "${targetCollection.name}_id")
        )
    `)

    // Create indexes for faster lookups
    await queryRunner.query(`
        CREATE INDEX IF NOT EXISTS "idx_${junctionTableName}_source" 
        ON "${junctionTableName}"("${sourceCollection.name}_id")
    `)

    await queryRunner.query(`
        CREATE INDEX IF NOT EXISTS "idx_${junctionTableName}_target" 
        ON "${junctionTableName}"("${targetCollection.name}_id")
    `)
}

/**
 * Create foreign key column for one-to-many relationship
 */
export async function createForeignKeyColumn(
    collection: ICollection,
    fieldName: string,
    targetCollection: ICollection,
    queryRunner: QueryRunner
): Promise<void> {
    const tableName = getCollectionTableName(collection)
    const targetTableName = getCollectionTableName(targetCollection)
    const columnName = `${fieldName}_id`

    // Check if column already exists
    const columnExists = await queryRunner.hasColumn(tableName, columnName)
    if (columnExists) {
        return // Column already exists
    }

    // Add foreign key column
    await queryRunner.query(`
        ALTER TABLE "${tableName}"
        ADD COLUMN "${columnName}" varchar(21)
    `)

    // Create index for faster lookups
    await queryRunner.query(`
        CREATE INDEX IF NOT EXISTS "idx_${tableName}_${columnName}"
        ON "${tableName}"("${columnName}")
    `)

    // Note: We don't add a foreign key constraint to avoid issues with
    // dynamic table creation. The relationship is maintained at the application level.
}

/**
 * Create related field in target collection
 */
export async function createRelatedField(
    sourceCollection: ICollection,
    targetCollection: ICollection,
    sourceFieldName: string,
    relatedFieldName: string,
    collectionManager: ICollectionManager,
    platformId: string
): Promise<void> {
    // Check if related field already exists
    const existingField = targetCollection.getField(relatedFieldName)
    if (existingField) {
        return // Field already exists
    }

    // Create related field options
    const relatedFieldOptions: LinkRowFieldOptions = {
        name: relatedFieldName,
        type: 'linkRow',
        targetCollection: sourceCollection.name,
        relationType: 'many-to-many', // Related field is always many-to-many
        createRelatedField: false, // Don't create another related field (would cause infinite loop)
    }

    // Add field to target collection
    await collectionManager.updateField(
        targetCollection.name,
        relatedFieldName,
        relatedFieldOptions,
        platformId
    )
}

/**
 * Load link row relationships for records
 */
export async function loadLinkRowRelations(
    records: any[],
    fieldName: string,
    sourceCollection: ICollection,
    targetCollection: ICollection,
    fieldOptions: LinkRowFieldOptions,
    queryRunner: QueryRunner
): Promise<void> {
    if (records.length === 0) {
        return
    }

    const relationType = fieldOptions.relationType || 'many-to-many'
    const sourceTableName = getCollectionTableName(sourceCollection)
    const targetTableName = getCollectionTableName(targetCollection)

    if (relationType === 'many-to-many') {
        // Load many-to-many relationships via junction table
        const junctionTableName = getJunctionTableName(
            sourceCollection.name,
            targetCollection.name,
            fieldName
        )

        const sourceIds = records
            .map(r => r.id)
            .filter((id): id is string => id !== null && id !== undefined)

        if (sourceIds.length === 0) {
            return
        }

        // Get all relationships from junction table
        const placeholders = sourceIds.map((_, i) => `$${i + 1}`).join(', ')
        const junctionQuery = `
            SELECT 
                "${sourceCollection.name}_id" as source_id,
                "${targetCollection.name}_id" as target_id
            FROM "${junctionTableName}"
            WHERE "${sourceCollection.name}_id" IN (${placeholders})
        `
        const relationships = await queryRunner.query(junctionQuery, sourceIds)

        // Get all target records
        const targetIds = [...new Set(relationships.map((r: any) => r.target_id))]
        if (targetIds.length === 0) {
            // No relationships, set empty arrays
            for (const record of records) {
                record[fieldName] = []
            }
            return
        }

        const targetPlaceholders = targetIds.map((_, i) => `$${i + 1}`).join(', ')
        const targetQuery = `SELECT * FROM "${targetTableName}" WHERE "id" IN (${targetPlaceholders})`
        const targetRecords = await queryRunner.query(targetQuery, targetIds)

        // Create map of target records
        const targetMap = new Map(targetRecords.map((r: any) => [r.id, r]))

        // Group relationships by source ID
        const relationshipMap = new Map<string, any[]>()
        for (const rel of relationships) {
            const sourceId = rel.source_id
            const targetId = rel.target_id
            const targetRecord = targetMap.get(targetId)
            if (targetRecord) {
                if (!relationshipMap.has(sourceId)) {
                    relationshipMap.set(sourceId, [])
                }
                relationshipMap.get(sourceId)!.push(targetRecord)
            }
        }

        // Attach related records to source records
        for (const record of records) {
            record[fieldName] = relationshipMap.get(record.id) || []
        }
    } else {
        // Load one-to-many relationships via foreign key
        const foreignKeyColumn = `${fieldName}_id`
        const sourceIds = records
            .map(r => r[foreignKeyColumn])
            .filter((id): id is string => id !== null && id !== undefined)

        if (sourceIds.length === 0) {
            // No foreign keys, set null
            for (const record of records) {
                record[fieldName] = null
            }
            return
        }

        const placeholders = sourceIds.map((_, i) => `$${i + 1}`).join(', ')
        const targetQuery = `SELECT * FROM "${targetTableName}" WHERE "id" IN (${placeholders})`
        const targetRecords = await queryRunner.query(targetQuery, sourceIds)

        // Create map of target records
        const targetMap = new Map(targetRecords.map((r: any) => [r.id, r]))

        // Attach related records to source records
        for (const record of records) {
            const targetId = record[foreignKeyColumn]
            record[fieldName] = targetMap.get(targetId) || null
        }
    }
}

/**
 * Save link row relationships for a record
 */
export async function saveLinkRowRelations(
    recordId: string,
    fieldName: string,
    sourceCollection: ICollection,
    targetCollection: ICollection,
    fieldOptions: LinkRowFieldOptions,
    relatedIds: string[],
    queryRunner: QueryRunner
): Promise<void> {
    const relationType = fieldOptions.relationType || 'many-to-many'

    if (relationType === 'many-to-many') {
        // Save many-to-many relationships via junction table
        const junctionTableName = getJunctionTableName(
            sourceCollection.name,
            targetCollection.name,
            fieldName
        )

        // Delete existing relationships
        await queryRunner.query(`
            DELETE FROM "${junctionTableName}"
            WHERE "${sourceCollection.name}_id" = $1
        `, [recordId])

        // Insert new relationships
        if (relatedIds.length > 0) {
            for (const targetId of relatedIds) {
                const linkId = apId()
                await queryRunner.query(`
                    INSERT INTO "${junctionTableName}" 
                    ("id", "${sourceCollection.name}_id", "${targetCollection.name}_id", "created")
                    VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
                    ON CONFLICT DO NOTHING
                `, [linkId, recordId, targetId])
            }
        }
    } else {
        // Save one-to-many relationship via foreign key
        const tableName = getCollectionTableName(sourceCollection)
        const foreignKeyColumn = `${fieldName}_id`
        const targetId = relatedIds.length > 0 ? relatedIds[0] : null

        await queryRunner.query(`
            UPDATE "${tableName}"
            SET "${foreignKeyColumn}" = $1
            WHERE "id" = $2
        `, [targetId, recordId])
    }
}

