/**
 * Collection Manager Plugin
 * 
 * Exposes the data model abstraction layer as a plugin.
 * This allows collections to be managed and used throughout Activepieces.
 */

import { FastifyInstance } from 'fastify'
import { Type } from '@sinclair/typebox'
import { StatusCodes } from 'http-status-codes'
import { ActivepiecesPlugin } from './activepieces-plugin'
import { CollectionManager } from '../data-models/collection-manager'
import { CollectionOptions, FieldOptions } from '../data-models/types'

// Export collection manager instance
export let collectionManager: CollectionManager

export class CollectionManagerPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'collection-manager',
        version: '1.0.0',
        description: 'Data model abstraction layer - manage collections and fields dynamically',
    }

    async load(): Promise<void> {
        // Initialize collection manager
        collectionManager = new CollectionManager()

        // Store on app for easy access
        ;(this.app as any).collectionManager = collectionManager

        // Register REST API endpoints

        // Helper to get platformId from request
        const getPlatformId = (request: any): string => {
            return request.principal?.platform?.id || 'default'
        }

        // List all collections for the platform
        this.app.get('/v1/collections', async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const collections = collectionManager.getCollections(platformId)
            return {
                collections: collections.map(c => ({
                    name: c.name,
                    label: c.options.label,
                    description: c.options.description,
                    fields: c.getFields().map(f => ({
                        name: f.options.name,
                        type: f.options.type,
                        label: f.options.label,
                        required: f.options.required,
                    })),
                })),
                total: collections.length,
            }
        })

        // Get collection details
        this.app.get<{
            Params: { name: string }
        }>('/v1/collections/:name', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const collection = collectionManager.getCollection(request.params.name, platformId)
            if (!collection) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            return {
                name: collection.name,
                options: collection.options,
                fields: collection.getFields().map(f => f.options),
            }
        })

        // Create a collection
        this.app.post<{
            Body: CollectionOptions
        }>('/v1/collections', {
            schema: {
                body: Type.Object({
                    name: Type.String(),
                    label: Type.Optional(Type.String()),
                    description: Type.Optional(Type.String()),
                    fields: Type.Array(
                        Type.Object({
                            name: Type.String(),
                            type: Type.String(),
                            label: Type.Optional(Type.String()),
                            required: Type.Optional(Type.Boolean()),
                            defaultValue: Type.Optional(Type.Any()),
                        })
                    ),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                await collectionManager.initialize(platformId)
                const collection = await collectionManager.defineCollection(request.body, platformId)
                return reply.code(StatusCodes.CREATED).send({
                    name: collection.name,
                    message: 'Collection created successfully',
                })
            } catch (error: any) {
                return reply.code(400).send({
                    error: error.message || 'Failed to create collection',
                })
            }
        })

        // Update a collection (extend with new fields or remove fields)
        this.app.patch<{
            Params: { name: string }
            Body: {
                fields?: Array<{ name: string; type: string; label?: string; required?: boolean }>
                updateFields?: Array<{ name: string; type?: string; label?: string; required?: boolean }>
                removeFields?: string[]
                label?: string
                description?: string
            }
        }>('/v1/collections/:name', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                body: Type.Object({
                    fields: Type.Optional(
                        Type.Array(
                            Type.Object({
                                name: Type.String(),
                                type: Type.String(),
                                label: Type.Optional(Type.String()),
                                required: Type.Optional(Type.Boolean()),
                            })
                        )
                    ),
                    updateFields: Type.Optional(
                        Type.Array(
                            Type.Object({
                                name: Type.String(),
                                type: Type.Optional(Type.String()),
                                label: Type.Optional(Type.String()),
                                required: Type.Optional(Type.Boolean()),
                            })
                        )
                    ),
                    removeFields: Type.Optional(Type.Array(Type.String())),
                    label: Type.Optional(Type.String()),
                    description: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                await collectionManager.initialize(platformId)
                
                // Remove fields if specified
                if (request.body.removeFields && request.body.removeFields.length > 0) {
                    for (const fieldName of request.body.removeFields) {
                        await collectionManager.removeField(request.params.name, fieldName, platformId)
                    }
                }
                
                // Update fields if specified
                if (request.body.updateFields && request.body.updateFields.length > 0) {
                    for (const fieldUpdate of request.body.updateFields) {
                        const fieldOptions: Partial<FieldOptions> = {}
                        if (fieldUpdate.type !== undefined) {
                            fieldOptions.type = fieldUpdate.type as any
                        }
                        if (fieldUpdate.label !== undefined) {
                            fieldOptions.label = fieldUpdate.label
                        }
                        if (fieldUpdate.required !== undefined) {
                            fieldOptions.required = fieldUpdate.required
                        }
                        
                        await collectionManager.updateField(
                            request.params.name,
                            fieldUpdate.name,
                            fieldOptions,
                            platformId
                        )
                    }
                }
                
                // Add/update fields if specified
                const updateData: Partial<CollectionOptions> = {}
                if (request.body.fields) {
                    updateData.fields = request.body.fields.map(f => ({
                        name: f.name,
                        type: f.type as FieldOptions['type'],
                        label: f.label,
                        required: f.required,
                    }))
                }
                if (request.body.label !== undefined) {
                    updateData.label = request.body.label
                }
                if (request.body.description !== undefined) {
                    updateData.description = request.body.description
                }
                
                const collection = await collectionManager.extendCollection(
                    request.params.name,
                    updateData,
                    platformId
                )
                return {
                    name: collection.name,
                    message: 'Collection updated successfully',
                }
            } catch (error: any) {
                return reply.code(404).send({
                    error: error.message || 'Collection not found',
                })
            }
        })

        // Delete a collection
        this.app.delete<{
            Params: { name: string }
        }>('/v1/collections/:name', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            
            if (!collectionManager.hasCollection(request.params.name, platformId)) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            await collectionManager.removeCollection(request.params.name, platformId)
            return { message: 'Collection deleted successfully' }
        })

        // Collection data endpoints

        // List records in a collection
        this.app.get<{
            Params: { name: string }
            Querystring: { limit?: number; offset?: number }
        }>('/v1/collections/:name/records', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            const records = await repository.find({
                limit: request.query.limit,
                offset: request.query.offset,
            })

            return {
                records,
                total: records.length,
            }
        })

        // Create a record
        this.app.post<{
            Params: { name: string }
            Body: Record<string, any>
        }>('/v1/collections/:name/records', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            try {
                const record = await repository.create(request.body)
                return reply.code(StatusCodes.CREATED).send(record)
            } catch (error: any) {
                request.log.error({ error, body: request.body }, 'Failed to create record')
                return reply.code(400).send({
                    error: error.message || 'Failed to create record',
                    details: error.errors || undefined,
                })
            }
        })

        // Get a record
        this.app.get<{
            Params: { name: string; id: string }
        }>('/v1/collections/:name/records/:id', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            const record = await repository.findOne({
                where: { id: request.params.id },
            })

            if (!record) {
                return reply.code(404).send({ error: 'Record not found' })
            }

            return record
        })

        // Update a record
        this.app.patch<{
            Params: { name: string; id: string }
            Body: Record<string, any>
        }>('/v1/collections/:name/records/:id', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            try {
                await repository.update({ id: request.params.id }, request.body)
                const record = await repository.findOne({
                    where: { id: request.params.id },
                })
                return record
            } catch (error: any) {
                return reply.code(400).send({
                    error: error.message || 'Failed to update record',
                })
            }
        })

        // Delete a record
        this.app.delete<{
            Params: { name: string; id: string }
        }>('/v1/collections/:name/records/:id', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    id: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            await repository.destroy({ id: request.params.id })
            return { message: 'Record deleted successfully' }
        })

        this.logger.info('CollectionManagerPlugin loaded - data model abstraction layer available')
    }
}

