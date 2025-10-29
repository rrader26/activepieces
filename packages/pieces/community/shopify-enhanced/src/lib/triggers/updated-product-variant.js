"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatedProductVariant = void 0;
const register_webhook_1 = require("../common/register-webhook");
exports.updatedProductVariant = (0, register_webhook_1.createShopifyWebhookTrigger)({
    name: 'updated_product_variant',
    displayName: 'Updated Product Variant',
    description: 'Triggered when a product variant is updated',
    topic: 'product_variants/update',
    sampleData: {
        id: 123456789,
        product_id: 987654321,
        title: 'Updated Variant Title',
        price: '29.99',
        sku: 'UPDATED-SKU-123',
        position: 1,
        inventory_policy: 'deny',
        compare_at_price: '39.99',
        fulfillment_service: 'manual',
        inventory_management: 'shopify',
        option1: 'Size',
        option2: 'Color',
        option3: null,
        created_at: '2023-01-01T00:00:00-05:00',
        updated_at: '2023-01-01T12:00:00-05:00',
        taxable: true,
        barcode: '123456789012',
        grams: 100,
        image_id: null,
        weight: 0.1,
        weight_unit: 'kg',
        inventory_item_id: 123456789,
        inventory_quantity: 10,
        old_inventory_quantity: 5,
        requires_shipping: true,
        admin_graphql_api_id: 'gid://shopify/ProductVariant/123456789',
    },
});
//# sourceMappingURL=updated-product-variant.js.map