"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTransactionAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
const types_1 = require("../common/types");
exports.createTransactionAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_transaction',
    displayName: 'Create Transaction',
    description: 'Create a new transaction.',
    props: {
        orderId: pieces_framework_1.Property.Number({
            displayName: 'Order',
            description: 'The ID of the order to create a transaction for.',
            required: true,
        }),
        kind: pieces_framework_1.Property.Dropdown({
            displayName: 'Type',
            required: true,
            refreshers: [],
            options: () => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                return {
                    options: Object.values(types_1.ShopifyTransactionKinds).map((kind) => {
                        return {
                            label: kind.charAt(0).toUpperCase() + kind.slice(1),
                            value: kind,
                        };
                    }),
                };
            }),
        }),
        currency: pieces_framework_1.Property.ShortText({
            displayName: 'Currency',
            required: false,
        }),
        amount: pieces_framework_1.Property.ShortText({
            displayName: 'Amount',
            required: false,
        }),
        authorization: pieces_framework_1.Property.ShortText({
            displayName: 'Authorization Key',
            required: false,
        }),
        parentId: pieces_framework_1.Property.Number({
            displayName: 'Parent ID',
            description: 'The ID of an associated transaction.',
            required: false,
        }),
        source: pieces_framework_1.Property.ShortText({
            displayName: 'Source',
            description: 'An optional origin of the transaction. Set to external to import a cash transaction for the associated order.',
            required: false,
        }),
        test: pieces_framework_1.Property.Checkbox({
            displayName: 'Test',
            description: 'Whether the transaction is a test transaction.',
            required: false,
            defaultValue: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { orderId, kind, currency, amount, parentId, source, test } = propsValue;
            return yield (0, common_1.createTransaction)(orderId, {
                amount,
                currency,
                kind,
                parent_id: parentId,
                source,
                test,
            }, auth);
        });
    },
});
//# sourceMappingURL=create-transaction.js.map