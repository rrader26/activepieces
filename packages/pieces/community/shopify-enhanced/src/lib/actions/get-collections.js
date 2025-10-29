"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCollectionsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
exports.getCollectionsAction = (0, pieces_framework_1.createAction)({
    name: 'get_collections',
    displayName: 'Get Collections',
    description: 'Get all collections.',
    props: {
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'The maximum number of collections to return',
            required: false,
            defaultValue: 50,
        }),
        page: pieces_framework_1.Property.Number({
            displayName: 'Page',
            description: 'The page number for pagination',
            required: false,
            defaultValue: 1,
        }),
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            description: 'Filter collections by title',
            required: false,
        }),
        productId: pieces_framework_1.Property.Number({
            displayName: 'Product ID',
            description: 'Filter collections that contain a specific product',
            required: false,
        }),
        published: pieces_framework_1.Property.Checkbox({
            displayName: 'Published Only',
            description: 'Only return published collections',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { limit = 50, page = 1, title, productId, published } = propsValue;
            let url = `https://${auth.shopName}.myshopify.com/admin/api/2023-10/collections.json?limit=${limit}&page=${page}`;
            if (title) {
                url += `&title=${encodeURIComponent(title)}`;
            }
            if (productId) {
                url += `&product_id=${productId}`;
            }
            if (published !== undefined) {
                url += `&published=${published}`;
            }
            const response = yield fetch(url, {
                method: 'GET',
                headers: {
                    'X-Shopify-Access-Token': auth.adminToken,
                    'Content-Type': 'application/json',
                },
            });
            if (!response.ok) {
                throw new Error(`Failed to get collections: ${response.statusText}`);
            }
            const data = yield response.json();
            return data;
        });
    },
});
//# sourceMappingURL=get-collections.js.map