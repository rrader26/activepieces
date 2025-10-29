"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsByPartNumberAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductsByPartNumberAction = (0, pieces_framework_1.createAction)({
    name: 'get_products_by_part_number',
    displayName: 'Get Products by Part Number',
    description: 'Get products by part number in the SSActiveWear catalog',
    props: {
        partNumber: pieces_framework_1.Property.ShortText({
            displayName: 'Part Number',
            description: 'Part number to search for (e.g., "00760")',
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
            const result = yield client.getProductsByPartNumber(propsValue.partNumber);
            // Apply client-side limiting if specified
            if (propsValue.limit && propsValue.limit > 0) {
                return result.slice(0, propsValue.limit);
            }
            return result;
        });
    },
});
//# sourceMappingURL=get-products-by-part-number.js.map