"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDraftOrderAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.createDraftOrderAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_draft_order',
    displayName: 'Create Draft Order',
    description: 'Create a new draft order.',
    props: {
        productId: pieces_framework_1.Property.Number({
            displayName: 'Product',
            description: 'The ID of the product to create the order with.',
            required: false,
        }),
        variantId: pieces_framework_1.Property.Number({
            displayName: 'Product Variant',
            description: 'The ID of the variant to create the order with.',
            required: false,
        }),
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            required: false,
        }),
        quantity: pieces_framework_1.Property.Number({
            displayName: 'Quantity',
            required: false,
            defaultValue: 1,
        }),
        price: pieces_framework_1.Property.ShortText({
            displayName: 'Price',
            required: false,
        }),
        customerId: pieces_framework_1.Property.ShortText({
            displayName: 'Customer',
            description: 'The ID of the customer to use.',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { productId, variantId, title, quantity, price, customerId } = propsValue;
            const draftOrder = {
                line_items: [
                    {
                        product_id: productId,
                        variant_id: variantId,
                        title,
                        quantity,
                        price,
                    },
                ],
            };
            if (customerId)
                draftOrder.customer = { id: +customerId };
            return yield (0, common_1.createDraftOrder)(draftOrder, auth);
        });
    },
});
//# sourceMappingURL=create-draft-order.js.map