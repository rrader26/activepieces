"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsByStyleIdAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductsByStyleIdAction = (0, pieces_framework_1.createAction)({
    name: 'get_products_by_style_id',
    displayName: 'Get Products by Style ID',
    description: 'Get products by style ID in the SSActiveWear catalog',
    props: {
        styleId: pieces_framework_1.Property.ShortText({
            displayName: 'Style ID',
            description: 'Style ID to search for (e.g., "39")',
            required: true,
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of products to return (optional, for client-side limiting)',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            const result = yield client.getProductsByStyleId(propsValue.styleId);
            // Apply client-side limiting if specified
            if (propsValue.limit && propsValue.limit > 0) {
                return result.slice(0, propsValue.limit);
            }
            return result;
        });
    },
});
//# sourceMappingURL=get-products-by-style-id.js.map