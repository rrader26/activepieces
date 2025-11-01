import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    ApId,
    assertNotNullOrUndefined,
    EndpointScope,
    PrincipalType,
    SERVICE_KEY_SECURITY_OPENAPI,
} from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, PlatformRole } from '@activepieces/shared'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { platformService } from '../../platform/platform.service'
import { projectService } from '../../project/project-service'
import { userService } from '../../user/user-service'
import { customProjectService } from './custom-project-service'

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

const DEFAULT_LIMIT_SIZE = 50

// Simplified ProjectWithLimits response schema
const CustomProjectWithLimitsSchema = Type.Object({
    id: Type.String(),
    created: Type.String(),
    updated: Type.String(),
    ownerId: Type.String(),
    displayName: Type.String(),
    notifyStatus: Type.String(),
    platformId: Type.String(),
    externalId: Type.Union([Type.String(), Type.Null()]),
    releasesEnabled: Type.Boolean(),
    metadata: Type.Union([Type.Record(Type.String(), Type.Any()), Type.Null()]),
    plan: Type.Object({
        tasks: Type.Union([Type.Number(), Type.Null()]),
        aiCredits: Type.Union([Type.Number(), Type.Null()]),
        locked: Type.Boolean(),
    }),
    usage: Type.Object({
        tasks: Type.Number(),
        aiCredits: Type.Number(),
        nextLimitResetDate: Type.Number(),
    }),
    analytics: Type.Object({
        activeFlows: Type.Number(),
        totalFlows: Type.Number(),
        totalUsers: Type.Number(),
        activeUsers: Type.Number(),
    }),
})

const CreateProjectRequestSchema = Type.Object({
    displayName: Type.String({ minLength: 1 }),
    externalId: Type.Optional(Type.String()),
    metadata: Type.Optional(Type.Record(Type.String(), Type.Any())),
})

const UpdateProjectRequestSchema = Type.Object({
    displayName: Type.Optional(Type.String({ minLength: 1 })),
    externalId: Type.Optional(Type.Union([Type.String(), Type.Null()])),
})

export const customProjectController: FastifyPluginAsyncTypebox = async (app) => {
    // Create project
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-projects'],
            description: 'Create a new project',
            body: CreateProjectRequestSchema,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.CREATED]: CustomProjectWithLimitsSchema,
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')
        const platform = await platformService.getOneOrThrow(platformId)

        const project = await projectService.create({
            ownerId: platform.ownerId,
            displayName: request.body.displayName,
            platformId,
            externalId: request.body.externalId ?? undefined,
            metadata: request.body.metadata ?? undefined,
        })

        const projectWithUsage = await customProjectService(request.log).getWithPlanAndUsageOrThrow(project.id)
        await reply.status(StatusCodes.CREATED).send(projectWithUsage)
    })

    // List projects
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-projects'],
            description: 'List all projects for the platform',
            querystring: Type.Object({
                externalId: Type.Optional(Type.String()),
                limit: Type.Optional(Type.Number({ minimum: 1, maximum: 100, default: DEFAULT_LIMIT_SIZE })),
                cursor: Type.Optional(Type.String()),
                displayName: Type.Optional(Type.String()),
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Object({
                    data: Type.Array(CustomProjectWithLimitsSchema),
                    next: Type.Union([Type.String(), Type.Null()]),
                    previous: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const result = await customProjectService(request.log).getAllForPlatform({
            platformId,
            externalId: request.query.externalId,
            cursorRequest: request.query.cursor ?? null,
            limit: request.query.limit ?? DEFAULT_LIMIT_SIZE,
            displayName: request.query.displayName,
        })

        return paginationHelper.createPage(result.data, {
            beforeCursor: result.cursor.beforeCursor,
            afterCursor: result.cursor.afterCursor,
        })
    })

    // Update project
    app.post('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-projects'],
            description: 'Update a project',
            params: Type.Object({
                id: ApId,
            }),
            body: UpdateProjectRequestSchema,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: CustomProjectWithLimitsSchema,
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        
        const project = await projectService.getOneOrThrow(request.params.id)
        
        // Verify project belongs to the platform
        if (project.platformId !== request.principal.platform.id) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        return customProjectService(request.log).update({
            platformId: request.principal.platform.id,
            projectId: request.params.id,
            request: {
                displayName: request.body.displayName,
                externalId: request.body.externalId,
            },
        })
    })

    // Delete project
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-projects'],
            description: 'Delete a project',
            params: Type.Object({
                id: ApId,
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        
        const project = await projectService.getOneOrThrow(request.params.id)
        
        // Verify project belongs to the platform
        if (project.platformId !== request.principal.platform.id) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        // Check if this is the current project (cannot delete active project)
        if (request.principal.projectId === request.params.id) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'ACTIVE_PROJECT',
                },
            })
        }

        await customProjectService(request.log).softDelete({
            id: request.params.id,
            platformId: request.principal.platform.id,
        })

        await reply.status(StatusCodes.NO_CONTENT).send()
    })
}

