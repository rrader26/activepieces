import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart, JSONB_COLUMN_TYPE } from '../../database/database-common'

export interface CustomApiKey {
    id: string
    created: Date
    updated: Date
    name: string
    description?: string
    platformId: string
    userId: string
    keyHash: string
    keyPrefix: string
    lastUsedAt?: Date
    isActive: boolean
    expiresAt?: Date
    permissions: string[]
}

export const CustomApiKeyEntity = new EntitySchema<CustomApiKey>({
    name: 'custom_api_keys',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        description: {
            type: String,
            nullable: true,
        },
        platformId: {
            type: String,
            nullable: false,
        },
        userId: {
            type: String,
            nullable: false,
        },
        keyHash: {
            type: String,
            nullable: false,
        },
        keyPrefix: {
            type: String,
            nullable: false,
        },
        lastUsedAt: {
            type: Date,
            nullable: true,
        },
        isActive: {
            type: Boolean,
            nullable: false,
            default: true,
        },
        expiresAt: {
            type: Date,
            nullable: true,
        },
        permissions: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: '[]',
        },
    },
    indices: [
        {
            name: 'IDX_custom_api_keys_platform_id',
            columns: ['platformId'],
        },
        {
            name: 'IDX_custom_api_keys_user_id',
            columns: ['userId'],
        },
        {
            name: 'IDX_custom_api_keys_key_hash',
            columns: ['keyHash'],
        },
        {
            name: 'IDX_custom_api_keys_active',
            columns: ['isActive'],
        },
    ],
})

