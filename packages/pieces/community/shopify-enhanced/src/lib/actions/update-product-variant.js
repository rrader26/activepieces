"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProductVariantAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
exports.updateProductVariantAction = (0, pieces_framework_1.createAction)({
    name: 'update_product_variant',
    displayName: 'Update Product Variant',
    description: 'Update an existing product variant.',
    props: {
        variantId: pieces_framework_1.Property.Number({
            displayName: 'Variant ID',
            description: 'The ID of the variant to update',
            required: true,
        }),
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            description: 'The title of the variant',
            required: false,
        }),
        price: pieces_framework_1.Property.Number({
            displayName: 'Price',
            description: 'The price of the variant',
            required: false,
        }),
        sku: pieces_framework_1.Property.ShortText({
            displayName: 'SKU',
            description: 'The SKU of the variant',
            required: false,
        }),
        inventoryQuantity: pieces_framework_1.Property.Number({
            displayName: 'Inventory Quantity',
            description: 'The inventory quantity of the variant',
            required: false,
        }),
        weight: pieces_framework_1.Property.Number({
            displayName: 'Weight',
            description: 'The weight of the variant',
            required: false,
        }),
        weightUnit: pieces_framework_1.Property.StaticDropdown({
            displayName: 'Weight Unit',
            description: 'The unit of weight',
            required: false,
            options: {
                options: [
                    { label: 'Grams', value: 'g' },
                    { label: 'Kilograms', value: 'kg' },
                    { label: 'Ounces', value: 'oz' },
                    { label: 'Pounds', value: 'lb' },
                ],
            },
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { variantId } = propsValue, variantData = tslib_1.__rest(propsValue, ["variantId"]);
            const response = yield fetch(`https://${auth.shopName}.myshopify.com/admin/api/2023-10/variants/${variantId}.json`, {
                method: 'PUT',
                headers: {
                    'X-Shopify-Access-Token': auth.adminToken,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    variant: variantData,
                }),
            });
            if (!response.ok) {
                throw new Error(`Failed to update variant: ${response.statusText}`);
            }
            const data = yield response.json();
            return data.variant;
        });
    },
});
//# sourceMappingURL=update-product-variant.js.map