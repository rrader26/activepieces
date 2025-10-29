"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFulfillmentEventAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
const types_1 = require("../common/types");
exports.createFulfillmentEventAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_fulfillment_event',
    displayName: 'Create Fulfillment Event',
    description: 'Create a new fulfillment event.',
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
        status: pieces_framework_1.Property.Dropdown({
            displayName: 'Status',
            required: true,
            refreshers: [],
            options: () => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                return {
                    options: Object.values(types_1.ShopifyFulfillmentEventStatuses).map((status) => {
                        return {
                            label: status.charAt(0).toUpperCase() +
                                status.slice(1).replaceAll('_', ' '),
                            value: status,
                        };
                    }),
                };
            }),
        }),
        message: pieces_framework_1.Property.ShortText({
            displayName: 'Message',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { orderId, fulfillmentId, status, message } = propsValue;
            return yield (0, common_1.createFulfillmentEvent)(fulfillmentId, orderId, {
                status,
                message,
            }, auth);
        });
    },
});
//# sourceMappingURL=create-fulfillment-event.js.map