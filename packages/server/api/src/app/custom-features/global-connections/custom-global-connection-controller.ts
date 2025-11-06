import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    apId,
    ApId,
    AppConnectionScope,
    AppConnectionWithoutSensitiveData,
    EndpointScope,
    ListGlobalConnectionsRequestQuery,
    PrincipalType,
    PlatformRole,
    SeekPage,
    SERVICE_KEY_SECURITY_OPENAPI,
    UpdateGlobalConnectionValueRequestBody,
    UpsertGlobalConnectionRequestBody,
} from '@activepieces/shared'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'
import { appConnectionService } from '../../app-connection/app-connection-service/app-connection-service'
import { securityHelper } from '../../helper/security-helper'
import { userService } from '../../user/user-service'

const DEFAULT_PAGE_SIZE = 10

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

export const customGlobalConnectionController: FastifyPluginAsyncTypebox = async (app) => {
    // Create or update global connection
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-global-connections'],
            description: 'Create or update a global connection',
            body: UpsertGlobalConnectionRequestBody,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.CREATED]: AppConnectionWithoutSensitiveData,
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        
        const appConnection = await appConnectionService(request.log).upsert({
            platformId: request.principal.platform.id,
            type: request.body.type,
            projectIds: request.body.projectIds,
            externalId: request.body.externalId ?? apId(),
            value: request.body.value,
            displayName: request.body.displayName,
            pieceName: request.body.pieceName,
            ownerId: await securityHelper.getUserIdFromRequest(request),
            scope: AppConnectionScope.PLATFORM,
            metadata: request.body.metadata,
        })
        
        await reply
            .status(StatusCodes.CREATED)
            .send(appConnection)
    })

    // Update global connection
    app.post('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-global-connections'],
            description: 'Update a global connection',
            body: UpdateGlobalConnectionValueRequestBody,
            params: Type.Object({
                id: ApId,
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: AppConnectionWithoutSensitiveData,
            },
        },
    }, async (request) => {
        await assertAdmin(request.principal)
        
        return appConnectionService(request.log).update({
            id: request.params.id,
            platformId: request.principal.platform.id,
            scope: AppConnectionScope.PLATFORM,
            projectIds: null,
            request: {
                displayName: request.body.displayName,
                projectIds: request.body.projectIds ?? null,
                metadata: request.body.metadata,
            },
        })
    })

    // List global connections
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-global-connections'],
            description: 'List global connections',
            querystring: ListGlobalConnectionsRequestQuery,
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: SeekPage(AppConnectionWithoutSensitiveData),
            },
        },
    }, async (request): Promise<SeekPage<AppConnectionWithoutSensitiveData>> => {
        await assertAdmin(request.principal)
        
        const { displayName, pieceName, status, cursor, limit } = request.query

        const appConnections = await appConnectionService(request.log).list({
            pieceName,
            displayName,
            status,
            platformId: request.principal.platform.id,
            projectId: null,
            scope: AppConnectionScope.PLATFORM,
            cursorRequest: cursor ?? null,
            limit: limit ?? DEFAULT_PAGE_SIZE,
            externalIds: undefined,
        })

        return {
            ...appConnections,
            data: appConnections.data.map(appConnectionService(request.log).removeSensitiveData),
        }
    })

    // Delete global connection
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-global-connections'],
            description: 'Delete a global connection',
            params: Type.Object({
                id: ApId,
            }),
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply): Promise<void> => {
        await assertAdmin(request.principal)
        
        const connection = await appConnectionService(request.log).getOneOrThrowWithoutValue({
            id: request.params.id,
            platformId: request.principal.platform.id,
            projectId: null,
        })
        
        await appConnectionService(request.log).delete({
            id: request.params.id,
            platformId: request.principal.platform.id,
            scope: AppConnectionScope.PLATFORM,
            projectId: null,
        })
        
        await reply.status(StatusCodes.NO_CONTENT).send()
    })
}

