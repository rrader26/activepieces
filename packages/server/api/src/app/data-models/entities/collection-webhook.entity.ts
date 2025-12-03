import { Flow, Platform } from '@activepieces/shared'
import { EntitySchema } from 'typeorm'
import { ApIdSchema, ARRAY_COLUMN_TYPE, BaseColumnSchemaPart, isPostgres } from '../../database/database-common'

type CollectionWebhookSchema = {
    id: string
    created: Date
    updated: Date
    platformId: string
    collectionName: string
    events: string[]
    flowId: string
    webhookUrl: string
    platform: Platform
    flow: Flow
}

export const CollectionWebhookEntity = new EntitySchema<CollectionWebhookSchema>({
    name: 'collection_webhook',
    columns: {
        ...BaseColumnSchemaPart,
        platformId: {
            ...ApIdSchema,
            nullable: false,
        },
        collectionName: {
            type: String,
            nullable: false,
        },
        events: {
            type: ARRAY_COLUMN_TYPE,
            array: isPostgres(),
        },
        flowId: {
            ...ApIdSchema,
            nullable: false,
        },
        webhookUrl: {
            type: String,
            nullable: false,
        },
    },
    indices: [
        {
            columns: ['platformId', 'collectionName', 'flowId'],
            name: 'idx_collection_webhook_platform_collection_flow',
        },
        {
            columns: ['collectionName'],
            name: 'idx_collection_webhook_collection_name',
        },
    ],
    relations: {
        platform: {
            type: 'many-to-one',
            target: 'platform',
            cascade: true,
            onDelete: 'CASCADE',
            joinColumn: {
                name: 'platformId',
                foreignKeyConstraintName: 'fk_collection_webhook_platform_id',
            },
        },
        flow: {
            type: 'many-to-one',
            target: 'flow',
            cascade: true,
            onDelete: 'CASCADE',
            joinColumn: {
                name: 'flowId',
                foreignKeyConstraintName: 'fk_collection_webhook_flow_id',
            },
        },
    },
})


