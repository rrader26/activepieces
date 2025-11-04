import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    assertNotNullOrUndefined,
    EndpointScope,
    ListFlowTemplatesRequest,
    PrincipalType,
    PlatformRole,
    SERVICE_KEY_SECURITY_OPENAPI,
    TemplateType,
} from '@activepieces/shared'
import { customFlowTemplateService, CreateCustomFlowTemplateRequest, CustomFlowTemplateResponse } from './custom-flow-template-service'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'
import { userService } from '../../user/user-service'

const CreateCustomFlowTemplateRequestSchema = Type.Object({
    description: Type.Optional(Type.String()),
    type: Type.Union([Type.Literal(TemplateType.PLATFORM), Type.Literal(TemplateType.PROJECT)]),
    template: Type.Any(), // FlowVersionTemplate - complex type, using Any for now
    blogUrl: Type.Optional(Type.String()),
    tags: Type.Optional(Type.Array(Type.String())),
    id: Type.Optional(Type.String()),
    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
})

const GetIdParamsSchema = Type.Object({
    id: Type.String(),
})

const ListResponseSchema = Type.Object({
    data: Type.Array(Type.Any()),
    next: Type.Union([Type.String(), Type.Null()]),
    previous: Type.Union([Type.String(), Type.Null()]),
})

async function assertAdmin(principal: { type: string; id: string; platform: { id: string } }): Promise<void> {
    if (principal.type === PrincipalType.SERVICE) {
        return
    }
    
    const user = await userService.getOneOrFail({
        id: principal.id,
    })
    
    if (user.platformRole !== PlatformRole.ADMIN) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'Admin access required',
            },
        })
    }
}

export const customFlowTemplateController: FastifyPluginAsyncTypebox = async (app) => {
    // Get template by ID
    app.get('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE, PrincipalType.UNKNOWN],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Get a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            response: {
                [StatusCodes.OK]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const template = await customFlowTemplateService.getById(
            request.params.id,
            request.log,
        )
        return reply.status(StatusCodes.OK).send(template)
    })

    // List templates
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE, PrincipalType.UNKNOWN],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'List custom flow templates',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            querystring: Type.Intersect([
                ListFlowTemplatesRequest,
                Type.Object({
                    limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000 })),
                    cursor: Type.Optional(Type.String()),
                }),
            ]),
            response: {
                [StatusCodes.OK]: ListResponseSchema,
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Extract pagination params and template filter params
        const { limit, cursor, ...templateFilters } = request.query
        const listRequest: ListFlowTemplatesRequest = templateFilters
        
        const result = await customFlowTemplateService.list(
            platformId,
            listRequest,
            request.log,
        )
        return reply.status(StatusCodes.OK).send(result)
    })

    // Create template
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Create a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: CreateCustomFlowTemplateRequestSchema,
            response: {
                [StatusCodes.CREATED]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const { type } = request.body
        
        // Ensure platform templates can only be created by platform admins
        if (type === TemplateType.PLATFORM) {
            await assertAdmin(request.principal)
        }

        const result = await customFlowTemplateService.upsert(
            platformId,
            request.principal.projectId,
            request.body,
            request.log,
        )

        return reply.status(StatusCodes.CREATED).send(result)
    })

    // Update template (uses upsert with id)
    app.put('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Update a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            body: CreateCustomFlowTemplateRequestSchema,
            response: {
                [StatusCodes.OK]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Verify template exists and belongs to this platform
        const existing = await customFlowTemplateService.getById(request.params.id, request.log)
        
        if (existing.platformId !== platformId) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        const result = await customFlowTemplateService.upsert(
            platformId,
            request.principal.projectId,
            {
                ...request.body,
                id: request.params.id,
            },
            request.log,
        )

        return reply.status(StatusCodes.OK).send(result)
    })

    // Delete template
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Delete a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Verify template exists and belongs to this platform
        const existing = await customFlowTemplateService.getById(request.params.id, request.log)
        
        if (existing.platformId !== platformId) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        await customFlowTemplateService.delete(request.params.id, request.log)
        return reply.status(StatusCodes.NO_CONTENT).send()
    })
}

