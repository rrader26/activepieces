import { apId } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../core/db/repo-factory'
import { CollectionWebhookEntity } from './entities/collection-webhook.entity'
import { CollectionWebhookEventType, CreateCollectionWebhookRequest } from '@activepieces/shared'
import { APArrayContains } from '../database/database-connection'

export const collectionWebhookRepo = repoFactory(CollectionWebhookEntity)

type CreateWebhookParams = {
    platformId: string
    collectionName: string
    request: CreateCollectionWebhookRequest
}

type DeleteWebhookParams = {
    platformId: string
    collectionName: string
    webhookId: string
}

type GetWebhooksParams = {
    platformId: string
    collectionName: string
    events: CollectionWebhookEventType[]
}

export const collectionWebhookService = {
    async createWebhook({
        platformId,
        collectionName,
        request,
    }: CreateWebhookParams) {
        return collectionWebhookRepo().save({
            id: apId(),
            platformId,
            collectionName,
            events: request.events,
            flowId: request.flowId,
            webhookUrl: request.webhookUrl,
        })
    },

    async deleteWebhook({
        platformId,
        collectionName,
        webhookId,
    }: DeleteWebhookParams): Promise<void> {
        await collectionWebhookRepo().delete({
            platformId,
            collectionName,
            id: webhookId,
        })
    },

    async getWebhooks({
        platformId,
        collectionName,
        events,
    }: GetWebhooksParams) {
        return collectionWebhookRepo().find({
            where: { 
                platformId, 
                collectionName, 
                ...APArrayContains('events', events) 
            },
        })
    },
}

