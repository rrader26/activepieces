"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFulfillmentAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getFulfillmentAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_fulfillment',
    displayName: 'Get Fulfillment',
    description: `Get a fulfillment.`,
    props: {
        orderId: pieces_framework_1.Property.Number({
            displayName: 'Order',
            description: 'The ID of the order.',
            required: true,
        }),
        fulfillmentId: pieces_framework_1.Property.Number({
            displayName: 'Fulfillment',
            description: 'The ID of the fulfillment.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { orderId, fulfillmentId } = propsValue;
            return yield (0, common_1.getFulfillment)(fulfillmentId, orderId, auth);
        });
    },
});
//# sourceMappingURL=get-fulfillment.js.map