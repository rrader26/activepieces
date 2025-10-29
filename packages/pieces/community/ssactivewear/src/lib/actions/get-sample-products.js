"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSampleProductsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getSampleProductsAction = (0, pieces_framework_1.createAction)({
    name: 'get_sample_products',
    displayName: 'Get Sample Products (Recommended)',
    description: 'Get a small sample of products using specific filters to avoid API timeouts',
    props: {
        styleName: pieces_framework_1.Property.ShortText({
            displayName: 'Style Name',
            description: 'Style name to filter by (e.g., "Gildan 5000", "Bella Canvas 3001CVC")',
            required: false,
            defaultValue: 'Gildan',
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of products to return (recommended: 10-50)',
            required: false,
            defaultValue: 25,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getProductsByStyle(propsValue.styleName || 'Gildan');
                // Apply client-side limiting
                const limit = Math.min(propsValue.limit || 25, 100);
                return result.slice(0, limit);
            }
            catch (error) {
                throw new Error(`Unable to fetch products for style "${propsValue.styleName}". Try a different style name or use 'Get Product' for a specific SKU. Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-sample-products.js.map