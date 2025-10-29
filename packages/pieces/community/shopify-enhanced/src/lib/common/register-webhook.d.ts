import { Trigger } from '@activepieces/pieces-framework';
export declare const createShopifyWebhookTrigger: ({ name, description, displayName, sampleData, topic, }: {
    name: string;
    description: string;
    displayName: string;
    topic: string;
    sampleData: Record<string, unknown>;
}) => Trigger;
