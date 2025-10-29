"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createShopifyWebhookTrigger = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const createShopifyWebhookTrigger = ({ name, description, displayName, sampleData, topic, }) => (0, pieces_framework_1.createTrigger)({
    auth: __1.shopifyAuth,
    name,
    description,
    displayName,
    props: {},
    sampleData: sampleData,
    type: pieces_framework_1.TriggerStrategy.WEBHOOK,
    onEnable(context) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            var _a;
            const shopName = context.auth.shopName;
            const response = yield pieces_common_1.httpClient.sendRequest({
                method: pieces_common_1.HttpMethod.POST,
                url: `https://${shopName}.myshopify.com/admin/api/2023-01/webhooks.json`,
                headers: {
                    'X-Shopify-Access-Token': context.auth.adminToken,
                },
                body: {
                    webhook: {
                        topic: topic,
                        address: context.webhookUrl,
                        format: 'json',
                    },
                },
            });
            yield ((_a = context.store) === null || _a === void 0 ? void 0 : _a.put(`shopify_webhook_id`, response.body.webhook.id));
            console.log('webhook created', response.body.webhook.id);
        });
    },
    onDisable(context) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            var _a;
            const webhookId = yield context.store.get(`shopify_webhook_id`);
            const shopName = context.auth.shopName;
            yield pieces_common_1.httpClient.sendRequest({
                method: pieces_common_1.HttpMethod.DELETE,
                url: `https://${shopName}.myshopify.com/admin/api/2023-01/webhooks/${webhookId}.json`,
                headers: {
                    'X-Shopify-Access-Token': context.auth.adminToken,
                },
            });
            yield ((_a = context.store) === null || _a === void 0 ? void 0 : _a.put(`shopify_webhook_id`, null));
        });
    },
    run(context) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            console.debug('trigger running', context);
            return [context.payload.body];
        });
    },
});
exports.createShopifyWebhookTrigger = createShopifyWebhookTrigger;
//# sourceMappingURL=register-webhook.js.map