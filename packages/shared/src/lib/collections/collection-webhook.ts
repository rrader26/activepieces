import { Static, Type } from '@sinclair/typebox'
import { BaseModelSchema } from '../common'

export enum CollectionWebhookEventType {
    RECORD_CREATED = 'RECORD_CREATED',
    RECORD_UPDATED = 'RECORD_UPDATED',
    RECORD_DELETED = 'RECORD_DELETED',
}

export const CollectionWebhook = Type.Object({
    ...BaseModelSchema,
    platformId: Type.String(),
    collectionName: Type.String(),
    events: Type.Array(Type.Enum(CollectionWebhookEventType)),
    flowId: Type.String(),
    webhookUrl: Type.String(),
})

export type CollectionWebhook = Static<typeof CollectionWebhook>

export const CreateCollectionWebhookRequest = Type.Object({
    events: Type.Array(Type.Enum(CollectionWebhookEventType)),
    webhookUrl: Type.String(),
    flowId: Type.String(),
})

export type CreateCollectionWebhookRequest = Static<typeof CreateCollectionWebhookRequest>


