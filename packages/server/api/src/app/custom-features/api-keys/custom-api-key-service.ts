import { cryptoUtils } from '@activepieces/server-shared'
import {
    ActivepiecesError,
    apId,
    assertNotNullOrUndefined,
    ErrorCode,
    isNil,
    SeekPage,
    secureApId,
} from '@activepieces/shared'
import { repoFactory } from '../../core/db/repo-factory'
import { CustomApiKeyEntity, CustomApiKey } from './custom-api-key-entity'

const API_KEY_LENGTH = 32
const API_KEY_PREFIX = 'ak_' // Custom prefix for your API keys

export interface CreateCustomApiKeyRequest {
    name: string
    description?: string
    platformId: string
    userId: string
    permissions?: string[]
    expiresAt?: Date
}

export interface CustomApiKeyResponse {
    id: string
    name: string
    description?: string
    keyPrefix: string
    created: string
    lastUsedAt?: string
    isActive: boolean
    expiresAt?: string
    permissions: string[]
}

export interface CustomApiKeyWithSecret extends CustomApiKeyResponse {
    secret: string
}

const repo = repoFactory<CustomApiKey>(CustomApiKeyEntity)

export const customApiKeyService = {
    async create(request: CreateCustomApiKeyRequest): Promise<CustomApiKeyWithSecret> {
        const secret = generateApiKeySecret()
        const keyHash = cryptoUtils.hashSHA256(secret)
        const keyPrefix = secret.substring(0, 8) + '...'

        const apiKey = await repo().save({
            id: apId(),
            name: request.name,
            description: request.description,
            platformId: request.platformId,
            userId: request.userId,
            keyHash,
            keyPrefix,
            isActive: true,
            expiresAt: request.expiresAt,
            permissions: request.permissions || [],
        })

        return {
            id: apiKey.id,
            name: apiKey.name,
            description: apiKey.description,
            keyPrefix: apiKey.keyPrefix,
            created: apiKey.created.toISOString(),
            lastUsedAt: apiKey.lastUsedAt?.toISOString(),
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt?.toISOString(),
            permissions: apiKey.permissions,
            secret,
        }
    },

    async list({ platformId, userId }: { platformId: string; userId: string }): Promise<{ data: CustomApiKeyResponse[]; next: null; previous: null }> {
        const data = await repo().findBy({
            platformId,
            userId,
        })

        const response = data.map(key => ({
            id: key.id,
            name: key.name,
            description: key.description,
            keyPrefix: key.keyPrefix,
            created: key.created.toISOString(),
            lastUsedAt: key.lastUsedAt?.toISOString(),
            isActive: key.isActive,
            expiresAt: key.expiresAt?.toISOString(),
            permissions: key.permissions,
        }))

        return {
            data: response,
            next: null,
            previous: null,
        }
    },

    async getById(id: string, platformId: string, userId: string): Promise<CustomApiKeyResponse | null> {
        const apiKey = await repo().findOneBy({ id, platformId, userId })
        if (isNil(apiKey)) {
            return null
        }
        return {
            id: apiKey.id,
            name: apiKey.name,
            description: apiKey.description,
            keyPrefix: apiKey.keyPrefix,
            created: apiKey.created.toISOString(),
            lastUsedAt: apiKey.lastUsedAt?.toISOString(),
            isActive: apiKey.isActive,
            expiresAt: apiKey.expiresAt?.toISOString(),
            permissions: apiKey.permissions,
        }
    },

    async getBySecret(secret: string): Promise<CustomApiKey | null> {
        const keyHash = cryptoUtils.hashSHA256(secret)
        return repo().findOneBy({
            keyHash,
            isActive: true,
        })
    },

    async updateLastUsed(id: string): Promise<void> {
        await repo().update(id, {
            lastUsedAt: new Date(),
        })
    },

    async toggleStatus(id: string, platformId: string, userId: string): Promise<void> {
        const apiKey = await repo().findOneBy({
            id,
            platformId,
            userId,
        })

        if (isNil(apiKey)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `API key with id ${id} not found`,
                },
            })
        }

        await repo().update(id, {
            isActive: !apiKey.isActive,
        })
    },

    async delete(id: string, platformId: string, userId: string): Promise<void> {
        const apiKey = await repo().findOneBy({
            id,
            platformId,
            userId,
        })

        if (isNil(apiKey)) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    message: `API key with id ${id} not found`,
                },
            })
        }

        await repo().delete(id)
    },

    async validatePermissions(apiKey: CustomApiKey, requiredPermission: string): Promise<boolean> {
        if (!apiKey.isActive) {
            return false
        }

        if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
            return false
        }

        return apiKey.permissions.includes(requiredPermission) || apiKey.permissions.includes('*')
    },
}

function generateApiKeySecret(): string {
    const randomPart = secureApId(API_KEY_LENGTH - API_KEY_PREFIX.length)
    return `${API_KEY_PREFIX}${randomPart}`
}
