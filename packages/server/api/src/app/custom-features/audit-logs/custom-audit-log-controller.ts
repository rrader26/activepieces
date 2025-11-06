import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { customAuditLogService, ListCustomAuditLogsRequest, CustomAuditLogResponse } from './custom-audit-log-service'
import { assertNotNullOrUndefined, EndpointScope, PrincipalType, SERVICE_KEY_SECURITY_OPENAPI } from '@activepieces/shared'
import { CustomAuditEventName } from './custom-audit-log-types'

const ListCustomAuditLogsRequestSchema = Type.Object({
    projectId: Type.Optional(Type.String()),
    userId: Type.Optional(Type.String()),
    action: Type.Optional(Type.String()),
    resource: Type.Optional(Type.String()),
    limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000 })),
    cursor: Type.Optional(Type.String()),
    createdBefore: Type.Optional(Type.String()),
    createdAfter: Type.Optional(Type.String()),
})

const GetCustomAuditLogRequest = {
    schema: {
        params: Type.Object({
            id: Type.String(),
        }),
        response: {
            [StatusCodes.OK]: Type.Object({
                id: Type.String(),
                created: Type.String(),
                action: Type.String(),
                resource: Type.String(),
                resourceId: Type.Optional(Type.String()),
                userId: Type.Optional(Type.String()),
                userEmail: Type.Optional(Type.String()),
                projectId: Type.Optional(Type.String()),
                projectDisplayName: Type.Optional(Type.String()),
                platformId: Type.String(),
                ip: Type.Optional(Type.String()),
                userAgent: Type.Optional(Type.String()),
                data: Type.Record(Type.String(), Type.Any()),
                metadata: Type.Record(Type.String(), Type.Any()),
            }),
            [StatusCodes.NOT_FOUND]: Type.Object({
                message: Type.String(),
            }),
        },
    },
}

export const customAuditLogController: FastifyPluginAsyncTypebox = async (app) => {
    // List Audit Logs
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-audit-logs'],
            description: 'List audit logs for the platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            querystring: ListCustomAuditLogsRequestSchema,
            response: {
                [StatusCodes.OK]: Type.Object({
                    data: Type.Array(Type.Object({
                        id: Type.String(),
                        created: Type.String(),
                        action: Type.String(),
                        resource: Type.String(),
                        resourceId: Type.Optional(Type.String()),
                        userId: Type.Optional(Type.String()),
                        userEmail: Type.Optional(Type.String()),
                        projectId: Type.Optional(Type.String()),
                        projectDisplayName: Type.Optional(Type.String()),
                        platformId: Type.String(),
                        ip: Type.Optional(Type.String()),
                        userAgent: Type.Optional(Type.String()),
                        data: Type.Record(Type.String(), Type.Any()),
                        metadata: Type.Record(Type.String(), Type.Any()),
                    })),
                    next: Type.Null(),
                    previous: Type.Null(),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        // In COMMUNITY edition, platformId might be null, use 'default' as fallback
        const platformId = platform?.id || 'default'

        const result = await customAuditLogService.list({
            platformId: platformId,
            projectId: request.query.projectId,
            userId: request.query.userId,
            action: request.query.action,
            resource: request.query.resource,
            limit: request.query.limit,
            cursor: request.query.cursor,
            createdBefore: request.query.createdBefore,
            createdAfter: request.query.createdAfter,
        })

        return reply.status(StatusCodes.OK).send(result)
    })

    // Get Audit Log by ID
    app.get('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        ...GetCustomAuditLogRequest,
        schema: {
            ...GetCustomAuditLogRequest.schema,
            tags: ['custom-audit-logs'],
            description: 'Get audit log by ID',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        assertNotNullOrUndefined(platform, 'platform')

        const auditLog = await customAuditLogService.getById(request.params.id, platform.id)

        if (!auditLog) {
            return reply.status(StatusCodes.NOT_FOUND).send({
                message: 'Audit log not found',
            })
        }

        return reply.status(StatusCodes.OK).send(auditLog)
    })

    // Create Audit Log (for testing purposes)
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-audit-logs'],
            description: 'Create an audit log entry',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                action: Type.Enum(CustomAuditEventName),
                resource: Type.String(),
                resourceId: Type.Optional(Type.String()),
                data: Type.Record(Type.String(), Type.Any()),
                metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
            }),
            response: {
                [StatusCodes.CREATED]: Type.Object({
                    id: Type.String(),
                    created: Type.String(),
                    action: Type.String(),
                    resource: Type.String(),
                    resourceId: Type.Optional(Type.String()),
                    userId: Type.Optional(Type.String()),
                    userEmail: Type.Optional(Type.String()),
                    projectId: Type.Optional(Type.String()),
                    projectDisplayName: Type.Optional(Type.String()),
                    platformId: Type.String(),
                    ip: Type.Optional(Type.String()),
                    userAgent: Type.Optional(Type.String()),
                    data: Type.Record(Type.String(), Type.Any()),
                    metadata: Type.Record(Type.String(), Type.Any()),
                }),
            },
        },
    }, async (request, reply) => {
        const { platform } = request.principal
        const userId = request.principal.id
        const projectId = request.principal.projectId
        assertNotNullOrUndefined(platform, 'platform')

        const auditLog = await customAuditLogService.create({
            action: request.body.action,
            resource: request.body.resource,
            resourceId: request.body.resourceId,
            data: request.body.data,
            metadata: request.body.metadata,
            userId,
            projectId,
            platformId: platform.id,
            ip: request.ip,
            userAgent: request.headers['user-agent'] as string,
        })

        return reply.status(StatusCodes.CREATED).send(auditLog)
    })
}
