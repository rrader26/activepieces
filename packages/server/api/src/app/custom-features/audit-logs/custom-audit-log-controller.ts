import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { customAuditLogService, ListCustomAuditLogsRequest, CustomAuditLogResponse } from './custom-audit-log-service'
import { assertNotNullOrUndefined } from '@activepieces/shared'
import { CustomAuditEventName } from './custom-audit-log-types'

const ListCustomAuditLogsRequestSchema = Type.Object({
    projectId: Type.Optional(Type.String()),
    userId: Type.Optional(Type.String()),
    action: Type.Optional(Type.String()),
    resource: Type.Optional(Type.String()),
    limit: Type.Optional(Type.Number()),
    cursor: Type.Optional(Type.String()),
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
        schema: {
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
        assertNotNullOrUndefined(platform, 'platform')

        const result = await customAuditLogService.list({
            platformId: platform.id,
            projectId: request.query.projectId,
            userId: request.query.userId,
            action: request.query.action,
            resource: request.query.resource,
            limit: request.query.limit,
            cursor: request.query.cursor,
        })

        return reply.status(StatusCodes.OK).send(result)
    })

    // Get Audit Log by ID
    app.get('/:id', GetCustomAuditLogRequest, async (request, reply) => {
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
        schema: {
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
