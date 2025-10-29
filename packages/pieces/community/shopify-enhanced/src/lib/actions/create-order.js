"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrderAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.createOrderAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_order',
    displayName: 'Create Order',
    description: 'Create a new order.',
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
        email: pieces_framework_1.Property.ShortText({
            displayName: 'Email',
            required: false,
        }),
        sendReceipt: pieces_framework_1.Property.Checkbox({
            displayName: 'Send Receipt',
            required: false,
            defaultValue: false,
        }),
        sendFulfillmentReceipt: pieces_framework_1.Property.Checkbox({
            displayName: 'Send Fulfillment Receipt',
            required: false,
            defaultValue: false,
        }),
        tags: pieces_framework_1.Property.ShortText({
            displayName: 'Tags',
            description: 'A string of comma-separated tags for filtering and search',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { productId, variantId, title, quantity, price, customerId, email, sendReceipt, sendFulfillmentReceipt, tags, } = propsValue;
            const order = {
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
                order.customer = { id: +customerId };
            if (email) {
                order.email = email;
                order.send_receipt = sendReceipt;
                order.send_fulfillment_receipt = sendFulfillmentReceipt;
            }
            if (tags)
                order.tags = tags;
            return yield (0, common_1.createOrder)(order, auth);
        });
    },
});
//# sourceMappingURL=create-order.js.map