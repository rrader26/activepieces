import { createTrigger, PieceAuth, TriggerStrategy } from '@activepieces/pieces-framework';
import { collectionsCommon } from '../common';
import { CollectionWebhookEventType } from '@activepieces/shared';

export const updatedRecordTrigger = createTrigger({
    name: 'updatedRecord',
    displayName: 'Record Updated',
    description: 'Triggers when a record is updated in the selected collection.',
    auth: PieceAuth.None(),
    props: {
        collection_name: collectionsCommon.collection_name,
    },
    sampleData: {},
    type: TriggerStrategy.WEBHOOK,
    async onEnable(context){
        const collectionName = context.propsValue.collection_name;
        if ((collectionName ?? '').toString().length === 0) {
            return;
        }

        const { id: webhookId } = await collectionsCommon.createWebhook({
            collectionName,
            events: [CollectionWebhookEventType.RECORD_UPDATED],
            webhookUrl: context.webhookUrl,
            flowId: context.flows.current.id,
            server: {
                apiUrl: context.server.apiUrl,
                token: context.server.token,
            },
        });

        context.store.put('webhookId', webhookId);
    },
    async onDisable(context){
        const collectionName = context.propsValue.collection_name;
        if ((collectionName ?? '').toString().length === 0) {
            return;
        }
        const webhookId = await context.store.get<string>('webhookId');
        if (!webhookId) {
            return;
        }

        await collectionsCommon.deleteWebhook({
            collectionName,
            webhookId: webhookId,
            server: {
                apiUrl: context.server.apiUrl,
                token: context.server.token,
            },
        });
    },
    async run(context){
        return [collectionsCommon.formatRecord(context.payload.body as any)]
    },
    async test(context) {
        return collectionsCommon.getRecentRecords({
            collectionName: context.propsValue.collection_name,
            context
        });
    }
});

