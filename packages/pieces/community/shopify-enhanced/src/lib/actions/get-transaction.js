"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTransactionAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getTransactionAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_transaction',
    displayName: 'Get Transaction',
    description: `Get an existing transaction's information.`,
    props: {
        orderId: pieces_framework_1.Property.Number({
            displayName: 'Order',
            description: 'The ID of the order.',
            required: true,
        }),
        transactionId: pieces_framework_1.Property.Number({
            displayName: 'Transaction',
            description: 'The ID of the transaction',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { orderId, transactionId } = propsValue;
            return yield (0, common_1.getTransaction)(transactionId, orderId, auth);
        });
    },
});
//# sourceMappingURL=get-transaction.js.map