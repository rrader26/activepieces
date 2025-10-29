"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchProductsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.searchProductsAction = (0, pieces_framework_1.createAction)({
    name: 'search_products',
    displayName: 'Get Products by Identifiers',
    description: 'Get specific products by SKU, GTIN, or YourSku (supports multiple identifiers, comma-separated)',
    props: {
        identifiers: pieces_framework_1.Property.ShortText({
            displayName: 'Product Identifiers',
            description: 'SKU, GTIN, or YourSku identifiers (e.g., "B00760004" or "81480,B00760004" for multiple)',
            required: true,
            defaultValue: 'B00760004',
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of products to return (optional)',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getProductsByIdentifiers(propsValue.identifiers);
                // Apply client-side limiting if specified
                if (propsValue.limit && propsValue.limit > 0) {
                    return result.slice(0, propsValue.limit);
                }
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch products for identifiers "${propsValue.identifiers}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=search-products.js.map