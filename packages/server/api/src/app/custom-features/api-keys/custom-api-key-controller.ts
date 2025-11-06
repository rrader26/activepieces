import {
    CreateCustomApiKeyRequest,
    CustomApiKeyResponse,
    CustomApiKeyWithSecret,
    customApiKeyService,
} from './custom-api-key-service'
import { ApId, SeekPage, EndpointScope, PrincipalType, SERVICE_KEY_SECURITY_OPENAPI } from '@activepieces/shared'
import { FastifyPluginAsyncTypebox, Type } from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
// Audit logging - using custom audit log service instead
import { customAuditLogService } from '../audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../audit-logs/custom-audit-log-types'

export const customApiKeyController: FastifyPluginAsyncTypebox = async (app) => {
    // Create API Key
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-api-keys'],
            description: 'Create a new API key',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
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
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.API_KEY_CREATED,
            resource: 'api_key',
            resourceId: apiKey.id,
            data: {
                name: request.body.name,
                permissions: request.body.permissions || [],
                expiresAt: request.body.expiresAt,
            },
            metadata: {},
        }, app.log)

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
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-api-keys'],
            description: 'List all API keys for the platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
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
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.API_KEY_UPDATED,
            resource: 'api_key',
            resourceId: request.params.id,
            data: {
                name: apiKey.name,
                newStatus: !apiKey.isActive,
                oldStatus: apiKey.isActive,
            },
            metadata: { action: 'toggle_status' },
        }, app.log)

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
        await customAuditLogService.logFromRequest(request, {
            action: CustomAuditEventName.API_KEY_DELETED,
            resource: 'api_key',
            resourceId: request.params.id,
            data: {
                name: apiKey.name,
                permissions: apiKey.permissions,
            },
            metadata: {},
        }, app.log)

        return reply.status(StatusCodes.OK).send({ success: true })
    })
}
