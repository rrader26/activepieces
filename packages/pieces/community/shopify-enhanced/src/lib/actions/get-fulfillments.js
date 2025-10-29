"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFulfillmentsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getFulfillmentsAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_fulfillments',
    displayName: 'Get Fulfillments',
    description: `Get an order's fulfillments.`,
    props: {
        orderId: pieces_framework_1.Property.Number({
            displayName: 'Order',
            description: 'The ID of the order.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { orderId } = propsValue;
            return yield (0, common_1.getFulfillments)(orderId, auth);
        });
    },
});
//# sourceMappingURL=get-fulfillments.js.map