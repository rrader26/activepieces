import {
    CreateCustomApiKeyRequest,
    CustomApiKeyResponse,
    CustomApiKeyWithSecret,
    customApiKeyService,
} from './custom-api-key-service'
import { ApId, SeekPage } from '@activepieces/shared'
import { FastifyPluginAsyncTypebox, Type } from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { auditLogger } from '../../core/audit/audit-logger'

export const customApiKeyController: FastifyPluginAsyncTypebox = async (app) => {
    // Create API Key
    app.post('/', {
        schema: {
            body: Type.Object({
                name: Type.String({ minLength: 1, maxLength: 100 }),
                description: Type.Optional(Type.String({ maxLength: 500 })),
                permissions: Type.Optional(Type.Array(Type.String())),
                expiresAt: Type.Optional(Type.String({ format: 'date-time' })),
            }),
            response: {
                [StatusCodes.CREATED]: Type.Object({
                    id: Type.String(),
                    name: Type.String(),
                    description: Type.Optional(Type.String()),
                    keyPrefix: Type.String(),
                    secret: Type.String(),
                    created: Type.String({ format: 'date-time' }),
                    isActive: Type.Boolean(),
                    expiresAt: Type.Optional(Type.String({ format: 'date-time' })),
                    permissions: Type.Array(Type.String()),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        const userId = request.principal.id

        const createRequest: CreateCustomApiKeyRequest = {
            name: request.body.name,
            description: request.body.description,
            platformId: platform.id,
            userId: userId,
            permissions: request.body.permissions,
            expiresAt: request.body.expiresAt ? new Date(request.body.expiresAt) : undefined,
        }

        const apiKey = await customApiKeyService.create(createRequest)

        // Log custom audit event
        await auditLogger.logApiKeyCreated(request, apiKey.id, request.body.name, {
            permissions: request.body.permissions || [],
            expiresAt: request.body.expiresAt,
        })

        return reply.status(StatusCodes.CREATED).send({
            id: apiKey.id,
            name: apiKey.name,
            description: apiKey.description,
            keyPrefix: apiKey.keyPrefix,
            secret: apiKey.secret,
            created: apiKey.created,
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt,
            permissions: apiKey.permissions,
        })
    })

    // List API Keys
    app.get('/', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Object({
                    data: Type.Array(Type.Object({
                        id: Type.String(),
                        name: Type.String(),
                        description: Type.Optional(Type.String()),
                        keyPrefix: Type.String(),
                        created: Type.String({ format: 'date-time' }),
                        lastUsedAt: Type.Optional(Type.String({ format: 'date-time' })),
                        isActive: Type.Boolean(),
                        expiresAt: Type.Optional(Type.String({ format: 'date-time' })),
                        permissions: Type.Array(Type.String()),
                    })),
                    next: Type.Null(),
                    previous: Type.Null(),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        const userId = request.principal.id

        const result = await customApiKeyService.list({
            platformId: platform.id,
            userId: userId,
        })

        return reply.status(StatusCodes.OK).send(result)
    })

    // Toggle API Key Status
    app.patch('/:id/toggle', {
        schema: {
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        const userId = request.principal.id

        const apiKey = await customApiKeyService.getById(request.params.id, platform.id, userId)
        if (!apiKey) {
            return reply.status(StatusCodes.NOT_FOUND).send({ success: false })
        }

        await customApiKeyService.toggleStatus(
            request.params.id,
            platform.id,
            userId
        )

        // Log custom audit event
        await auditLogger.logApiKeyUpdated(request, request.params.id, apiKey.name, 'toggle_status', {
            newStatus: !apiKey.isActive,
            oldStatus: apiKey.isActive,
        })

        return reply.status(StatusCodes.OK).send({ success: true })
    })

    // Delete API Key
    app.delete('/:id', {
        schema: {
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        const userId = request.principal.id

        const apiKey = await customApiKeyService.getById(request.params.id, platform.id, userId)
        if (!apiKey) {
            return reply.status(StatusCodes.NOT_FOUND).send({ success: false })
        }

        await customApiKeyService.delete(
            request.params.id,
            platform.id,
            userId
        )

        // Log custom audit event
        await auditLogger.logApiKeyDeleted(request, request.params.id, apiKey.name, {
            permissions: apiKey.permissions,
        })

        return reply.status(StatusCodes.OK).send({ success: true })
    })
}
