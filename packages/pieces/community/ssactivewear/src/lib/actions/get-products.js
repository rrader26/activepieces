"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductsAction = (0, pieces_framework_1.createAction)({
    name: 'get_products',
    displayName: 'Get Products by Style',
    description: 'Get products filtered by style name (supports multiple styles, comma-separated)',
    props: {
        styles: pieces_framework_1.Property.ShortText({
            displayName: 'Style Names',
            description: 'Style names to filter by (e.g., "Gildan 5000" or "00760,Gildan 5000" for multiple)',
            required: true,
            defaultValue: 'Gildan 5000',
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
                const result = yield client.getProductsByStyle(propsValue.styles);
                // Apply client-side limiting if specified
                if (propsValue.limit && propsValue.limit > 0) {
                    return result.slice(0, propsValue.limit);
                }
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch products for styles "${propsValue.styles}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-products.js.map