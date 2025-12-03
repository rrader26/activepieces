import { CollectionWebhookEventType } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { collectionWebhookService } from './collection-webhook.service'
import { WebhookFlowVersionToRun } from '../webhooks/webhook-handler'
import { webhookService } from '../webhooks/webhook.service'

type TriggerWebhooksParams = {
    platformId: string
    collectionName: string
    eventType: CollectionWebhookEventType
    data: any
    logger: FastifyBaseLogger
    authorization: string
}

export const collectionWebhookTriggerService = {
    async triggerWebhooks({
        platformId,
        collectionName,
        eventType,
        data,
        logger,
        authorization,
    }: TriggerWebhooksParams): Promise<void> {
        const webhooks = await collectionWebhookService.getWebhooks({
            platformId,
            collectionName,
            events: [eventType],
        })

        if (webhooks.length === 0) {
            return
        }
        
        await Promise.all(webhooks.map((webhook) => {
            return webhookService.handleWebhook({
                async: true,
                flowId: webhook.flowId,
                flowVersionToRun: WebhookFlowVersionToRun.LOCKED_FALL_BACK_TO_LATEST,
                saveSampleData: false,
                data: async (_projectId: string) => ({
                    method: 'POST',
                    headers: {
                        authorization,
                    },
                    body: data,
                    queryParams: {},
                }),
                execute: true,
                logger,
                failParentOnFailure: true,
            })
        }))
    },
}


