import {
    ActivepiecesError,
    ErrorCode,
    PrincipalType,
} from '@activepieces/shared'
import { FastifyRequest } from 'fastify'
import { customApiKeyService } from '../api-keys/custom-api-key-service'
import { BaseSecurityHandler } from '../../core/security/security-handler'

// Extend FastifyRequest to include customApiKey
declare module 'fastify' {
    interface FastifyRequest {
        customApiKey?: {
            id: string
            permissions: string[]
            userId: string
            platformId: string
        }
    }
}

export class CustomApiKeyAuthnHandler extends BaseSecurityHandler {
    private static readonly HEADER_NAME = 'x-api-key'

    protected canHandle(request: FastifyRequest): Promise<boolean> {
        const routeMatches = request.headers[CustomApiKeyAuthnHandler.HEADER_NAME] !== undefined
        const skipAuth = request.routeOptions.config?.skipAuth ?? false
        return Promise.resolve(routeMatches && !skipAuth)
    }

    protected async doHandle(request: FastifyRequest): Promise<void> {
        const apiKey = request.headers[CustomApiKeyAuthnHandler.HEADER_NAME] as string

        if (!apiKey) {
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_API_KEY,
                params: {},
            })
        }

        const apiKeyRecord = await customApiKeyService.getBySecret(apiKey)

        if (!apiKeyRecord) {
            throw new ActivepiecesError({
                code: ErrorCode.INVALID_API_KEY,
                params: {},
            })
        }

        // Update last used timestamp
        await customApiKeyService.updateLastUsed(apiKeyRecord.id)

        // Set the principal for the request
        request.principal = {
            id: apiKeyRecord.userId,
            type: PrincipalType.USER,
            projectId: apiKeyRecord.platformId, // Using platformId as projectId for simplicity
            platform: {
                id: apiKeyRecord.platformId,
            },
        }

        // Store the API key record for permission checking
        request.customApiKey = apiKeyRecord
    }
}
