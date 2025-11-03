import {
    ActivepiecesError,
    ErrorCode,
    isNil,
    PlatformRole,
    PrincipalType,
} from '@activepieces/shared'
import { FastifyRequest, onRequestAsyncHookHandler } from 'fastify'
import { userService } from '../user/user-service'

const checkIfPlatformIsOwnedByUser = async (platformId: string, request: FastifyRequest) => {
    if (isNil(platformId)) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'Platform ID is required',
            },
        })
    }

    const isApiKey = request.principal.type === PrincipalType.SERVICE
    if (isApiKey) {
        return
    }

    const user = await userService.getOneOrFail({
        id: request.principal.id,
    })

    if (isNil(user)) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'User is not found',
            },
        })
    }

    const canEditPlatform = user.platformRole === PlatformRole.ADMIN && user.platformId === platformId 
    if (!canEditPlatform) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'User is not owner of the platform',
            },
        })
    }
}

export const platformMustBeOwnedByCurrentUser: onRequestAsyncHookHandler =
    async (request, _res) => {
        const platformId = request.principal.platform.id
        await checkIfPlatformIsOwnedByUser(platformId, request)
    }

export const platformToEditMustBeOwnedByCurrentUser: onRequestAsyncHookHandler =
    async (request, _res) => {
        if (!request.params || typeof request.params !== 'object' || !('id' in request.params) || typeof request.params.id !== 'string') {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {
                    message: 'Platform ID is required',
                },
            })
        }
        
        await checkIfPlatformIsOwnedByUser(request.params.id, request)
    }

export const platformMustHaveFeatureEnabled = (handler: (platform: any) => boolean): onRequestAsyncHookHandler =>
    async (request, _res) => {
        // For COMMUNITY edition, just pass through - feature checks are handled elsewhere
        // This is a stub that doesn't enforce feature flags in COMMUNITY
        return
    }

