"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOrderAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
const zod_1 = require("zod");
const pieces_common_1 = require("@activepieces/pieces-common");
exports.updateOrderAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'update_order',
    displayName: 'Update Order',
    description: 'Update an existing order.',
    props: {
        id: pieces_framework_1.Property.ShortText({
            displayName: 'Order',
            description: 'The ID of the order.',
            required: true,
        }),
        email: pieces_framework_1.Property.ShortText({
            displayName: 'Email',
            required: false,
        }),
        phoneNumber: pieces_framework_1.Property.ShortText({
            displayName: 'Phone Number',
            required: false,
        }),
        tags: pieces_framework_1.Property.ShortText({
            displayName: 'Tags',
            description: 'A string of comma-separated tags for filtering and search',
            required: false,
        }),
        note: pieces_framework_1.Property.ShortText({
            displayName: 'Note',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            yield pieces_common_1.propsValidation.validateZod(propsValue, {
                email: zod_1.z.string().email().optional(),
            });
            const { id, email, phoneNumber, tags, note } = propsValue;
            return yield (0, common_1.updateOrder)(+id, {
                email,
                phone: phoneNumber,
                tags,
                note,
            }, auth);
        });
    },
});
//# sourceMappingURL=update-order.js.map