/**
 * Collection Manager
 * 
 * Manages collections and provides the main API for the data model abstraction layer.
 */

import { DataSource } from 'typeorm'
import { apId } from '@activepieces/shared'
import { databaseConnection } from '../database/database-connection'
import {
    ICollection,
    ICollectionManager,
    IRepository,
    CollectionOptions,
    MergeOptions,
    FieldOptions,
} from './types'
import { Collection } from './collection'
import { CollectionRepository } from './repository'
import { CollectionDefinition } from './entities/collection-definition.entity'
import { FieldDefinition } from './entities/field-definition.entity'

export class CollectionManager implements ICollectionManager {
    private collections: Map<string, ICollection> = new Map()
    private repositories: Map<string, new (collection: ICollection, collectionManager?: ICollectionManager) => IRepository> = new Map()
    private initialized: boolean = false

    constructor() {
        // Register default repository
        this.registerRepository('Repository', CollectionRepository)
    }

    /**
     * Initialize - load collections from database for a platform
     */
    async initialize(platformId: string): Promise<void> {
        await this.loadCollectionsFromDatabase(platformId)
    }

    get dataSource(): DataSource {
        return databaseConnection()
    }

    /**
     * Register a repository class
     */
    registerRepository(name: string, repositoryClass: new (collection: ICollection, collectionManager?: ICollectionManager) => IRepository): void {
        this.repositories.set(name, repositoryClass)
    }

    /**
     * Get registered repository class
     */
    private getRepositoryClass(name: string = 'Repository'): new (collection: ICollection, collectionManager?: ICollectionManager) => IRepository {
        const RepositoryClass = this.repositories.get(name)
        if (!RepositoryClass) {
            throw new Error(`Repository ${name} not found`)
        }
        return RepositoryClass
    }

    /**
     * Define a new collection
     */
    async defineCollection(options: CollectionOptions, platformId: string): Promise<ICollection> {
        // Check if collection exists for this platform
        const key = `${platformId}:${options.name}`
        if (this.collections.has(key)) {
            throw new Error(`Collection ${options.name} already exists for this platform`)
        }

        const collection = new Collection(options, this)
        
        // Create repository for collection
        const RepositoryClass = this.getRepositoryClass(options.repository)
        collection.repository = new RepositoryClass(collection, this)

        this.collections.set(key, collection)

        // Save to database
        await this.saveCollectionToDatabase(collection, platformId)

        return collection
    }

    /**
     * Load collections from database for a specific platform
     */
    async loadCollectionsFromDatabase(platformId: string): Promise<void> {
        try {
            const db = this.dataSource
            const collectionRepo = db.getRepository('collection_definition')
            const fieldRepo = db.getRepository('field_definition')

            const collectionDefs = await collectionRepo.find({
                where: { platformId },
                order: { created: 'ASC' },
            })

            for (const def of collectionDefs) {
                // Load fields for this collection
                const fieldDefs = await fieldRepo.find({
                    where: { collectionName: def.name },
                    order: { sortOrder: 'ASC' },
                })

                // Convert to CollectionOptions
                const options: CollectionOptions = {
                    name: def.name,
                    label: def.label,
                    description: def.description,
                    fields: fieldDefs.map(f => ({
                        name: f.name,
                        type: f.type as any,
                        ...f.options,
                    })),
                    ...def.options,
                }

                // Create collection (don't save, already in DB)
                const collection = new Collection(options, this)
                const RepositoryClass = this.getRepositoryClass(options.repository)
                collection.repository = new RepositoryClass(collection, this)

                const key = `${platformId}:${def.name}`
                this.collections.set(key, collection)
            }
        } catch (error) {
            // If tables don't exist yet, that's okay - they'll be created by migration
            console.warn('Failed to load collections from database (tables may not exist yet):', error)
        }
    }

    /**
     * Save collection to database
     */
    private async saveCollectionToDatabase(collection: ICollection, platformId: string): Promise<void> {
        try {
            const db = this.dataSource
            const collectionRepo = db.getRepository('collection_definition')
            const fieldRepo = db.getRepository('field_definition')

            // Check if collection already exists
            const existing = await collectionRepo.findOne({
                where: { name: collection.name, platformId },
            })

            // Save or update collection definition
            const collectionDef: Partial<CollectionDefinition> = {
                id: existing?.id || apId(), // Use existing ID or generate new one
                name: collection.name,
                label: collection.options.label,
                description: collection.options.description,
                platformId,
                options: {
                    repository: collection.options.repository,
                    filterTargetKey: collection.options.filterTargetKey,
                    tableName: collection.options.tableName,
                    schema: collection.options.schema,
                    timestamps: collection.options.timestamps,
                    softDelete: collection.options.softDelete,
                },
            }

            await collectionRepo.save(collectionDef)

            // Delete existing fields
            await fieldRepo.delete({ collectionName: collection.name })

            // Save fields
            const fields = collection.getFields()
            for (let i = 0; i < fields.length; i++) {
                const field = fields[i]
                
                // Check if field already exists
                const existingField = await fieldRepo.findOne({
                    where: { collectionName: collection.name, name: field.options.name },
                })
                
                const fieldDef: Partial<FieldDefinition> = {
                    id: existingField?.id || apId(), // Use existing ID or generate new one
                    collectionName: collection.name,
                    name: field.options.name,
                    type: field.options.type,
                    options: {
                        description: field.options.description,
                        label: field.options.label,
                        required: field.options.required,
                        unique: field.options.unique,
                        defaultValue: field.options.defaultValue,
                        primaryKey: field.options.primaryKey,
                        autoIncrement: field.options.autoIncrement,
                        target: field.options.target,
                        foreignKey: field.options.foreignKey,
                        sourceKey: field.options.sourceKey,
                        elementType: field.options.elementType,
                        validation: field.options.validation,
                        ...field.options,
                    },
                    sortOrder: i,
                }

                await fieldRepo.save(fieldDef)
            }
        } catch (error) {
            // If tables don't exist yet, log warning but don't fail
            console.warn('Failed to save collection to database (tables may not exist yet):', error)
        }
    }

    /**
     * Extend an existing collection
     */
    async extendCollection(name: string, options: Partial<CollectionOptions>, platformId: string): Promise<ICollection> {
        const key = `${platformId}:${name}`
        const collection = this.collections.get(key)
        if (!collection) {
            throw new Error(`Collection ${name} not found for this platform`)
        }

        // If fields are being updated, merge them
        if (options.fields && options.fields.length > 0) {
            const existingFields = collection.getFields()
            const existingFieldNames = new Set(existingFields.map(f => f.options.name))
            
            // Add new fields (only add if they don't already exist)
            for (const newField of options.fields) {
                if (!existingFieldNames.has(newField.name)) {
                    collection.setField(newField.name, newField)
                }
            }
        }

        // Update other options (label, description, etc.) but don't overwrite fields
        const { fields, ...otherOptions } = options
        collection.updateOptions(otherOptions)
        
        // Save updated collection to database (this will save ALL fields, including existing ones)
        await this.saveCollectionToDatabase(collection, platformId)
        
        return collection
    }

    /**
     * Update a field in a collection
     */
    async updateField(collectionName: string, fieldName: string, fieldOptions: Partial<FieldOptions>, platformId: string): Promise<void> {
        const key = `${platformId}:${collectionName}`
        const collection = this.collections.get(key)
        if (!collection) {
            throw new Error(`Collection ${collectionName} not found for this platform`)
        }

        const existingField = collection.getField(fieldName)
        if (!existingField) {
            throw new Error(`Field ${fieldName} not found in collection ${collectionName}`)
        }

        // Merge existing field options with new options
        const updatedOptions: FieldOptions = {
            ...existingField.options,
            ...fieldOptions,
            name: fieldName, // Ensure name doesn't change
        }

        collection.setField(fieldName, updatedOptions)
        
        // Save updated collection to database
        await this.saveCollectionToDatabase(collection, platformId)
    }

    /**
     * Remove a field from a collection
     */
    async removeField(collectionName: string, fieldName: string, platformId: string): Promise<void> {
        const key = `${platformId}:${collectionName}`
        const collection = this.collections.get(key)
        if (!collection) {
            throw new Error(`Collection ${collectionName} not found for this platform`)
        }

        collection.removeField(fieldName)
        
        // Save updated collection to database
        await this.saveCollectionToDatabase(collection, platformId)
    }

    /**
     * Get a collection by name for a platform
     */
    getCollection(name: string, platformId: string): ICollection | undefined {
        const key = `${platformId}:${name}`
        return this.collections.get(key)
    }

    /**
     * Get all collections for a platform, optionally filtered by applicationId
     */
    getCollections(platformId: string, applicationId?: string): ICollection[] {
        let filtered = Array.from(this.collections.entries())
            .filter(([key]) => key.startsWith(`${platformId}:`))
            .map(([, collection]) => collection)
        
        // Filter by applicationId if provided
        if (applicationId) {
            // Collections loaded from database have applicationId stored in their metadata
            // We need to check the collection definition in the database
            // For now, we'll filter based on the collection's stored applicationId
            // This requires checking the database, so we'll do it in the API endpoint instead
            return filtered
        } else {
            // If no applicationId, only return collections without an applicationId
            // This also requires database lookup, so we'll handle it in the API endpoint
            return filtered
        }
    }

    /**
     * Check if collection exists for a platform
     */
    hasCollection(name: string, platformId: string): boolean {
        const key = `${platformId}:${name}`
        return this.collections.has(key)
    }

    /**
     * Remove a collection
     */
    async removeCollection(name: string, platformId: string): Promise<void> {
        const db = this.dataSource
        
        try {
            // Delete from database
            const collectionRepo = db.getRepository('collection_definition')
            const fieldRepo = db.getRepository('field_definition')
            
            await fieldRepo.delete({ collectionName: name })
            await collectionRepo.delete({ name, platformId })
        } catch (error) {
            console.warn('Failed to delete collection from database:', error)
        }

        // Remove from memory
        const key = `${platformId}:${name}`
        this.collections.delete(key)
    }

    /**
     * Get repository for a collection
     */
    getRepository(name: string, platformId: string): IRepository | undefined {
        const collection = this.getCollection(name, platformId)
        return collection?.repository
    }

    /**
     * Sync collections to database
     * 
     * Note: This is a placeholder. In a full implementation, this would:
     * 1. Create TypeORM entities dynamically
     * 2. Run migrations
     * 3. Sync schema changes
     * 
     * For now, collections use in-memory storage via CollectionRepository
     */
    async sync(): Promise<void> {
        // TODO: Implement database sync
        // This would involve:
        // - Creating TypeORM EntitySchema dynamically for each collection
        // - Running migrations
        // - Updating existing tables
        // 
        // For now, collections work with in-memory storage
        // Future: Integrate with TypeORM's dynamic entity system
    }
}

