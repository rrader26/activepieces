"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCustomerOrdersAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getCustomerOrdersAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_customer_orders',
    displayName: 'Get Customer Orders',
    description: `Get an existing customer's orders.`,
    props: {
        customerId: pieces_framework_1.Property.ShortText({
            displayName: 'Customer ID',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { customerId } = propsValue;
            return yield (0, common_1.getCustomerOrders)(customerId, auth);
        });
    },
});
//# sourceMappingURL=get-customer-orders.js.map