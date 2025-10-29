"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsWithFieldsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductsWithFieldsAction = (0, pieces_framework_1.createAction)({
    name: 'get_products_with_fields',
    displayName: 'Get Products with Specific Fields',
    description: 'Get products with only specific fields to reduce response size',
    props: {
        sku: pieces_framework_1.Property.ShortText({
            displayName: 'SKU',
            description: 'Product SKU to get fields for',
            required: true,
            defaultValue: 'B00760003',
        }),
        fields: pieces_framework_1.Property.ShortText({
            displayName: 'Fields',
            description: 'Comma-separated list of fields to return (e.g., "Sku,Gtin,Qty,CustomerPrice")',
            required: true,
            defaultValue: 'Sku,Gtin,Qty,CustomerPrice',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getProductsWithFields(propsValue.sku, propsValue.fields);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch products for SKU "${propsValue.sku}" with fields "${propsValue.fields}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-products-with-fields.js.map