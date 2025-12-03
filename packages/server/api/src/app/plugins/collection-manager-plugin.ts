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
import { databaseConnection } from '../database/database-connection'
import { IsNull } from 'typeorm'
import { PrincipalType } from '@activepieces/shared'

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
        this.app.get<{
            Querystring: { applicationId?: string }
        }>('/v1/collections', {
            schema: {
                querystring: Type.Object({
                    applicationId: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const applicationId = request.query.applicationId
            await collectionManager.initialize(platformId)
            
            // Get collections from database filtered by applicationId
            const dataSource = databaseConnection()
            const collectionRepo = dataSource.getRepository('collection_definition')
            
            const whereClause: any = { platformId }
            if (applicationId) {
                // If applicationId is provided, show collections for that application or without applicationId
                whereClause.applicationId = applicationId
            } else {
                // If no applicationId, only show collections without an applicationId
                whereClause.applicationId = IsNull()
            }
            
            const collectionDefs = await collectionRepo.find({
                where: whereClause,
                order: { created: 'ASC' },
            })
            
            // Get the actual collection objects from the manager
            const allCollections = collectionManager.getCollections(platformId)
            const filteredCollections = allCollections.filter(c => {
                const def = collectionDefs.find(d => d.name === c.name)
                return def !== undefined
            })
            
            return {
                collections: filteredCollections.map(c => ({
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
                total: filteredCollections.length,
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
            Querystring: { 
                limit?: number
                offset?: number
                search?: string
                filter?: string // JSON string of FilterGroup or FilterCondition
                order?: string // JSON string of SortOption[] or object
                groupBy?: string // Comma-separated string or JSON array
                aggregations?: string // JSON string of AggregationOption[]
                applicationId?: string
            }
        }>('/v1/collections/:name/records', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                querystring: Type.Object({
                    limit: Type.Optional(Type.Number()),
                    offset: Type.Optional(Type.Number()),
                    search: Type.Optional(Type.String()),
                    filter: Type.Optional(Type.String()),
                    order: Type.Optional(Type.String()),
                    groupBy: Type.Optional(Type.String()),
                    aggregations: Type.Optional(Type.String()),
                    applicationId: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const applicationId = request.query.applicationId
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            // Parse filter if provided
            let filter: any = undefined
            if (request.query.filter) {
                try {
                    filter = JSON.parse(request.query.filter)
                } catch (e) {
                    return reply.code(400).send({ error: 'Invalid filter format' })
                }
            }

            // Parse order if provided
            let order: any = undefined
            if (request.query.order) {
                try {
                    order = JSON.parse(request.query.order)
                } catch (e) {
                    return reply.code(400).send({ error: 'Invalid order format' })
                }
            }

            // Parse groupBy if provided (can be comma-separated string or JSON array)
            let groupBy: string | string[] | undefined = undefined
            if (request.query?.groupBy) {
                try {
                    // Try parsing as JSON first (for array)
                    groupBy = JSON.parse(request.query.groupBy)
                } catch (e) {
                    // If not JSON, treat as comma-separated string
                    groupBy = request.query.groupBy.split(',').map((f: string) => f.trim()).filter((f: string) => f)
                }
            }

            // Parse aggregations if provided
            let aggregations: any = undefined
            if (request.query?.aggregations) {
                try {
                    aggregations = JSON.parse(request.query.aggregations)
                } catch (e) {
                    return reply.code(400).send({ error: 'Invalid aggregations format' })
                }
            }

            const result = await repository.find({
                limit: request.query.limit,
                offset: request.query.offset,
                search: request.query.search,
                filter,
                order,
                groupBy,
                aggregations,
            })

            // Check if result includes aggregations (when not grouped)
            let records: any[]
            let aggregationsResult: any = undefined
            
            if (result && typeof result === 'object' && 'records' in result && 'aggregations' in result) {
                records = (result as any).records as any[]
                aggregationsResult = (result as any).aggregations
            } else {
                records = result as any[]
            }

            // Get total count (for pagination)
            const total = await repository.count({
                search: request.query.search,
                filter,
            })

            return {
                records,
                total,
                aggregations: aggregationsResult,
            }
        })

        // Export collection records
        this.app.get<{
            Params: { name: string }
            Querystring: { format?: 'csv' | 'xlsx' }
        }>('/v1/collections/:name/export', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                querystring: Type.Object({
                    format: Type.Optional(Type.Union([Type.Literal('csv'), Type.Literal('xlsx')])),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            await collectionManager.initialize(platformId)
            const repository = collectionManager.getRepository(request.params.name, platformId)
            if (!repository) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            const collection = collectionManager.getCollection(request.params.name, platformId)
            if (!collection) {
                return reply.code(404).send({ error: 'Collection not found' })
            }

            const format = request.query.format || 'csv'
            const dataSource = databaseConnection()
            const queryRunner = dataSource.createQueryRunner()

            try {
                // Get all records
                const records = await repository.find({ limit: 10000 }) // Limit to prevent memory issues

                // Import export handler
                const { exportToCSV, exportToExcel } = await import('../data-models/export-handler')

                if (format === 'csv') {
                    const csv = await exportToCSV(collection, records)
                    reply.header('Content-Type', 'text/csv')
                    reply.header('Content-Disposition', `attachment; filename="${request.params.name}.csv"`)
                    return reply.send(csv)
                } else {
                    const excel = await exportToExcel(collection, records)
                    reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
                    reply.header('Content-Disposition', `attachment; filename="${request.params.name}.xlsx"`)
                    return reply.send(excel)
                }
            } finally {
                await queryRunner.release()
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
                
                // Trigger webhook asynchronously
                const { collectionWebhookTriggerService } = await import('../data-models/collection-webhook-trigger.service')
                const { CollectionWebhookEventType } = await import('@activepieces/shared')
                collectionWebhookTriggerService.triggerWebhooks({
                    platformId,
                    collectionName: request.params.name,
                    eventType: CollectionWebhookEventType.RECORD_CREATED,
                    data: { record },
                    logger: this.logger,
                    authorization: request.headers.authorization || '',
                }).catch(err => {
                    this.logger.error({ err, platformId, collectionName: request.params.name }, 'Failed to trigger collection webhook')
                })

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
                
                // Trigger webhook asynchronously
                if (record) {
                    const { collectionWebhookTriggerService } = await import('../data-models/collection-webhook-trigger.service')
                    const { CollectionWebhookEventType } = await import('@activepieces/shared')
                    collectionWebhookTriggerService.triggerWebhooks({
                        platformId,
                        collectionName: request.params.name,
                        eventType: CollectionWebhookEventType.RECORD_UPDATED,
                        data: { record },
                        logger: this.logger,
                        authorization: request.headers.authorization || '',
                    }).catch(err => {
                        this.logger.error({ err, platformId, collectionName: request.params.name }, 'Failed to trigger collection webhook')
                    })
                }
                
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

            // Get record before deletion for webhook
            const record = await repository.findOne({
                where: { id: request.params.id },
            })
            
            await repository.destroy({ id: request.params.id })
            
            // Trigger webhook asynchronously
            if (record) {
                const { collectionWebhookTriggerService } = await import('../data-models/collection-webhook-trigger.service')
                const { CollectionWebhookEventType } = await import('@activepieces/shared')
                collectionWebhookTriggerService.triggerWebhooks({
                    platformId,
                    collectionName: request.params.name,
                    eventType: CollectionWebhookEventType.RECORD_DELETED,
                    data: { record },
                    logger: this.logger,
                    authorization: request.headers.authorization || '',
                }).catch(err => {
                    this.logger.error({ err, platformId, collectionName: request.params.name }, 'Failed to trigger collection webhook')
                })
            }
            
            return { message: 'Record deleted successfully' }
        })

        // Webhook endpoints for collections
        this.app.post<{
            Params: { name: string }
            Body: { events: string[]; webhookUrl: string; flowId: string }
        }>('/v1/collections/:name/webhooks', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                body: Type.Object({
                    events: Type.Array(Type.String()),
                    webhookUrl: Type.String(),
                    flowId: Type.String(),
                }),
            },
        }, async (request) => {
            const platformId = getPlatformId(request)
            const { collectionWebhookService } = await import('../data-models/collection-webhook.service')
            const { CollectionWebhookEventType } = await import('@activepieces/shared')
            
            return collectionWebhookService.createWebhook({
                platformId,
                collectionName: request.params.name,
                request: {
                    events: request.body.events as any[],
                    webhookUrl: request.body.webhookUrl,
                    flowId: request.body.flowId,
                },
            })
        })

        this.app.delete<{
            Params: { name: string; webhookId: string }
        }>('/v1/collections/:name/webhooks/:webhookId', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    webhookId: Type.String(),
                }),
            },
        }, async (request, reply) => {
            const platformId = getPlatformId(request)
            const { collectionWebhookService } = await import('../data-models/collection-webhook.service')
            
            await collectionWebhookService.deleteWebhook({
                platformId,
                collectionName: request.params.name,
                webhookId: request.params.webhookId,
            })
            
            return reply.code(StatusCodes.NO_CONTENT).send()
        })

        // ============================================
        // Form View Endpoints
        // ============================================

        // Helper to get projectId from request
        const getProjectId = (request: any): string | undefined => {
            return request.principal?.projectId
        }

        const { formViewService } = await import('../data-models/form-view-service')
        const formViewServiceInstance = formViewService(this.logger)

        // List form views for a collection
        this.app.get<{
            Params: { name: string }
            Querystring: { applicationId?: string }
        }>('/v1/collections/:name/forms', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                querystring: Type.Object({
                    applicationId: Type.Optional(Type.String()),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                const applicationId = request.query.applicationId
                const projectId = getProjectId(request)

                const formViews = await formViewServiceInstance.list(
                    request.params.name,
                    platformId,
                    applicationId
                )

                return { formViews }
            } catch (error: any) {
                this.logger.error({ error: error.message }, 'Failed to list form views')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to list form views',
                })
            }
        })

        // Get form view by ID
        this.app.get<{
            Params: { name: string; formId: string }
        }>('/v1/collections/:name/forms/:formId', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    formId: Type.String(),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                const formView = await formViewServiceInstance.getById(request.params.formId, platformId)
                return formView
            } catch (error: any) {
                if (error.code === 'ENTITY_NOT_FOUND') {
                    return reply.code(StatusCodes.NOT_FOUND).send({ error: error.message })
                }
                this.logger.error({ error: error.message }, 'Failed to get form view')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get form view',
                })
            }
        })

        // Create form view
        this.app.post<{
            Params: { name: string }
            Querystring: { applicationId?: string }
            Body: {
                name: string
                title?: string
                description?: string
                enabled?: boolean
                fields?: any[]
                submitButtonText?: string
                successMessage?: string
                redirectUrl?: string
                metadata?: Record<string, any>
            }
        }>('/v1/collections/:name/forms', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                }),
                querystring: Type.Object({
                    applicationId: Type.Optional(Type.String()),
                }),
                body: Type.Object({
                    name: Type.String(),
                    title: Type.Optional(Type.String()),
                    description: Type.Optional(Type.String()),
                    enabled: Type.Optional(Type.Boolean()),
                    fields: Type.Optional(Type.Array(Type.Any())),
                    submitButtonText: Type.Optional(Type.String()),
                    successMessage: Type.Optional(Type.String()),
                    redirectUrl: Type.Optional(Type.String()),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                const projectId = getProjectId(request)
                const applicationId = request.query?.applicationId as string | undefined

                const formView = await formViewServiceInstance.create({
                    collectionName: request.params.name,
                    name: request.body.name,
                    title: request.body.title,
                    description: request.body.description,
                    platformId,
                    applicationId,
                    projectId,
                    enabled: request.body.enabled,
                    fields: request.body.fields,
                    submitButtonText: request.body.submitButtonText,
                    successMessage: request.body.successMessage,
                    redirectUrl: request.body.redirectUrl,
                    metadata: request.body.metadata,
                })

                return reply.code(StatusCodes.CREATED).send(formView)
            } catch (error: any) {
                this.logger.error({ error: error.message }, 'Failed to create form view')
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    error: error.message || 'Failed to create form view',
                })
            }
        })

        // Update form view
        this.app.patch<{
            Params: { name: string; formId: string }
            Body: {
                title?: string
                description?: string
                enabled?: boolean
                fields?: any[]
                submitButtonText?: string
                successMessage?: string
                redirectUrl?: string
                metadata?: Record<string, any>
            }
        }>('/v1/collections/:name/forms/:formId', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    formId: Type.String(),
                }),
                body: Type.Object({
                    title: Type.Optional(Type.String()),
                    description: Type.Optional(Type.String()),
                    enabled: Type.Optional(Type.Boolean()),
                    fields: Type.Optional(Type.Array(Type.Any())),
                    submitButtonText: Type.Optional(Type.String()),
                    successMessage: Type.Optional(Type.String()),
                    redirectUrl: Type.Optional(Type.String()),
                    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                const formView = await formViewServiceInstance.update(
                    request.params.formId,
                    platformId,
                    request.body
                )
                return formView
            } catch (error: any) {
                if (error.code === 'ENTITY_NOT_FOUND') {
                    return reply.code(StatusCodes.NOT_FOUND).send({ error: error.message })
                }
                this.logger.error({ error: error.message }, 'Failed to update form view')
                return reply.code(StatusCodes.BAD_REQUEST).send({
                    error: error.message || 'Failed to update form view',
                })
            }
        })

        // Delete form view
        this.app.delete<{
            Params: { name: string; formId: string }
        }>('/v1/collections/:name/forms/:formId', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    formId: Type.String(),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                await formViewServiceInstance.delete(request.params.formId, platformId)
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                if (error.code === 'ENTITY_NOT_FOUND') {
                    return reply.code(StatusCodes.NOT_FOUND).send({ error: error.message })
                }
                this.logger.error({ error: error.message }, 'Failed to delete form view')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete form view',
                })
            }
        })

        // Regenerate public token
        this.app.post<{
            Params: { name: string; formId: string }
        }>('/v1/collections/:name/forms/:formId/regenerate-token', {
            schema: {
                params: Type.Object({
                    name: Type.String(),
                    formId: Type.String(),
                }),
            },
        }, async (request, reply) => {
            try {
                const platformId = getPlatformId(request)
                const formView = await formViewServiceInstance.regenerateToken(request.params.formId, platformId)
                return formView
            } catch (error: any) {
                if (error.code === 'ENTITY_NOT_FOUND') {
                    return reply.code(StatusCodes.NOT_FOUND).send({ error: error.message })
                }
                this.logger.error({ error: error.message }, 'Failed to regenerate token')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to regenerate token',
                })
            }
        })

        // ============================================
        // Public Form Submission Endpoint (No Auth Required)
        // ============================================

        // Submit form data (public endpoint - no authentication required)
        this.app.post<{
            Params: { token: string }
            Body: Record<string, any>
        }>('/v1/public/forms/:token/submit', {
            schema: {
                params: Type.Object({
                    token: Type.String(),
                }),
                body: Type.Record(Type.String(), Type.Any()),
            },
            // Disable authentication for this endpoint
            config: {
                skipAuth: true,
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                // Get form view by public token
                const formView = await formViewServiceInstance.getByPublicToken(request.params.token)

                if (!formView.enabled) {
                    return reply.code(StatusCodes.FORBIDDEN).send({
                        error: 'Form is disabled',
                    })
                }

                // Validate and prepare form data
                const formData: Record<string, any> = {}
                const errors: string[] = []

                // Process each field configuration
                for (const fieldConfig of formView.fields) {
                    if (!fieldConfig.visible) {
                        continue // Skip hidden fields
                    }

                    const fieldValue = request.body[fieldConfig.fieldName]

                    // Check required fields
                    if (fieldConfig.required && (fieldValue === undefined || fieldValue === null || fieldValue === '')) {
                        errors.push(`${fieldConfig.label || fieldConfig.fieldName} is required`)
                        continue
                    }

                    // Apply default value if field is empty
                    if ((fieldValue === undefined || fieldValue === null || fieldValue === '') && fieldConfig.defaultValue !== undefined) {
                        formData[fieldConfig.fieldName] = fieldConfig.defaultValue
                        continue
                    }

                    // Validate field value
                    if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
                        if (fieldConfig.validation) {
                            const validation = fieldConfig.validation
                            
                            // Min/Max validation
                            if (validation.min !== undefined) {
                                const numValue = Number(fieldValue)
                                if (isNaN(numValue) || numValue < validation.min) {
                                    errors.push(`${fieldConfig.label || fieldConfig.fieldName} must be at least ${validation.min}`)
                                    continue
                                }
                            }
                            
                            if (validation.max !== undefined) {
                                const numValue = Number(fieldValue)
                                if (isNaN(numValue) || numValue > validation.max) {
                                    errors.push(`${fieldConfig.label || fieldConfig.fieldName} must be at most ${validation.max}`)
                                    continue
                                }
                            }

                            // Pattern validation
                            if (validation.pattern && typeof fieldValue === 'string') {
                                const regex = new RegExp(validation.pattern)
                                if (!regex.test(fieldValue)) {
                                    errors.push(validation.customMessage || `${fieldConfig.label || fieldConfig.fieldName} format is invalid`)
                                    continue
                                }
                            }
                        }

                        formData[fieldConfig.fieldName] = fieldValue
                    }
                }

                if (errors.length > 0) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'Validation failed',
                        errors,
                    })
                }

                // Create record in collection
                await collectionManager.initialize(formView.platformId)
                const collection = collectionManager.getCollection(formView.collectionName, formView.platformId)
                
                if (!collection) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Collection not found',
                    })
                }

                const repository = collectionManager.getRepository(formView.collectionName, formView.platformId)
                if (!repository) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Collection repository not found',
                    })
                }

                const record = await repository.create(formData)

                // Increment submission count
                await formViewServiceInstance.incrementSubmissionCount(formView.id)

                // Return success response
                return reply.code(StatusCodes.CREATED).send({
                    success: true,
                    message: formView.successMessage || 'Form submitted successfully',
                    record,
                    redirectUrl: formView.redirectUrl,
                })
            } catch (error: any) {
                this.logger.error({ error: error.message }, 'Failed to submit form')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to submit form',
                })
            }
        })

        // Get public form by token (for rendering)
        this.app.get<{
            Params: { token: string }
        }>('/v1/public/forms/:token', {
            schema: {
                params: Type.Object({
                    token: Type.String(),
                }),
            },
            // Disable authentication for this endpoint
            config: {
                skipAuth: true,
                allowedPrincipals: [PrincipalType.UNKNOWN, PrincipalType.USER, PrincipalType.SERVICE],
            },
        }, async (request, reply) => {
            try {
                const formView = await formViewServiceInstance.getByPublicToken(request.params.token)
                
                // Return form configuration (without sensitive data)
                return {
                    id: formView.id,
                    title: formView.title,
                    description: formView.description,
                    fields: formView.fields.filter(f => f.visible),
                    submitButtonText: formView.submitButtonText || 'Submit',
                    successMessage: formView.successMessage,
                }
            } catch (error: any) {
                if (error.code === 'ENTITY_NOT_FOUND') {
                    return reply.code(StatusCodes.NOT_FOUND).send({ error: 'Form not found' })
                }
                this.logger.error({ error: error.message }, 'Failed to get form')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get form',
                })
            }
        })

        this.logger.info('CollectionManagerPlugin loaded - data model abstraction layer available')
    }
}

