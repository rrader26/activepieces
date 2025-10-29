"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchProductsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.searchProductsAction = (0, pieces_framework_1.createAction)({
    name: 'search_products',
    displayName: 'Search Products',
    description: 'Search products in SanMar catalog',
    props: {
        query: pieces_framework_1.Property.ShortText({
            displayName: 'Search Query',
            description: 'Search term for products',
            required: true,
        }),
        page: pieces_framework_1.Property.Number({
            displayName: 'Page',
            description: 'Page number for pagination',
            required: false,
            defaultValue: 1,
        }),
        perPage: pieces_framework_1.Property.Number({
            displayName: 'Per Page',
            description: 'Number of products per page (max 100)',
            required: false,
            defaultValue: 50,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SanMarClient(auth);
            const result = yield client.searchProducts(propsValue.query, propsValue.page || 1, propsValue.perPage || 50);
            return result;
        });
    },
});
//# sourceMappingURL=search-products.js.map