"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addProductToCollectionAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
exports.addProductToCollectionAction = (0, pieces_framework_1.createAction)({
    name: 'add_product_to_collection',
    displayName: 'Add Product to Collection',
    description: 'Add a product to a collection.',
    props: {
        collectionId: pieces_framework_1.Property.Number({
            displayName: 'Collection ID',
            description: 'The ID of the collection',
            required: true,
        }),
        productId: pieces_framework_1.Property.Number({
            displayName: 'Product ID',
            description: 'The ID of the product to add',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { collectionId, productId } = propsValue;
            const response = yield fetch(`https://${auth.shopName}.myshopify.com/admin/api/2023-10/collections/${collectionId}/products.json`, {
                method: 'POST',
                headers: {
                    'X-Shopify-Access-Token': auth.adminToken,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    product_id: productId,
                }),
            });
            if (!response.ok) {
                throw new Error(`Failed to add product to collection: ${response.statusText}`);
            }
            const data = yield response.json();
            return data;
        });
    },
});
//# sourceMappingURL=add-product-to-collection.js.map