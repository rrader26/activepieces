import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    assertNotNullOrUndefined,
    EndpointScope,
    PrincipalType,
    SERVICE_KEY_SECURITY_OPENAPI,
    PlatformAnalyticsReport,
} from '@activepieces/shared'
import { ActivepiecesError, ErrorCode, PlatformRole } from '@activepieces/shared'
import { userService } from '../../user/user-service'
import { customAnalyticsService } from './custom-analytics-service'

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

const PlatformAnalyticsReportSchema = Type.Object({
    id: Type.String(),
    created: Type.String(),
    updated: Type.String(),
    totalUsers: Type.Number(),
    activeUsers: Type.Number(),
    activeFlows: Type.Number(),
    totalFlows: Type.Number(),
    totalProjects: Type.Number(),
    uniquePiecesUsed: Type.Number(),
    activeFlowsWithAI: Type.Number(),
    topProjects: Type.Array(Type.Object({
        id: Type.String(),
        displayName: Type.String(),
        activeFlows: Type.Number(),
        totalFlows: Type.Number(),
    })),
    activeProjects: Type.Number(),
    tasksUsage: Type.Array(Type.Object({
        day: Type.String(),
        totalTasks: Type.Number(),
    })),
    topPieces: Type.Array(Type.Object({
        name: Type.String(),
        displayName: Type.String(),
        logoUrl: Type.String(),
        usageCount: Type.Number(),
    })),
    platformId: Type.String(),
})

export const customAnalyticsController: FastifyPluginAsyncTypebox = async (app) => {
    // Get analytics report
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-analytics'],
            description: 'Get platform analytics report',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: PlatformAnalyticsReportSchema,
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Always generate fresh report on GET (could be cached in future)
        return customAnalyticsService(request.log).generateReport(platformId)
    })

    // Refresh analytics report
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-analytics'],
            description: 'Refresh platform analytics report',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: PlatformAnalyticsReportSchema,
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Generate fresh report
        return customAnalyticsService(request.log).generateReport(platformId)
    })
}

