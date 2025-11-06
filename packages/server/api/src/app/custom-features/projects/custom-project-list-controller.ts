import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    EndpointScope,
    PrincipalType,
    SERVICE_KEY_SECURITY_OPENAPI,
} from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, PlatformRole } from '@activepieces/shared'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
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

// Simplified ProjectWithLimits response schema (matching what frontend expects)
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

export const customProjectListController: FastifyPluginAsyncTypebox = async (app) => {
    // Get single project by ID
    app.get('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-projects'],
            description: 'Get a project by ID',
            params: Type.Object({
                id: Type.String(),
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: CustomProjectWithLimitsSchema,
            },
        },
    }, async (request) => {
        const projectWithUsage = await customProjectService(request.log).getWithPlanAndUsageOrThrow(request.params.id)
        
        // Verify project belongs to the platform
        if (projectWithUsage.platformId !== request.principal.platform.id) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }
        
        return projectWithUsage
    })

    // List projects for platform (admin only)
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
                limit: Type.Optional(Type.Number({ minimum: 1, maximum: 1000, default: DEFAULT_LIMIT_SIZE })),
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
}

