"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsByWarehousesAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductsByWarehousesAction = (0, pieces_framework_1.createAction)({
    name: 'get_products_by_warehouses',
    displayName: 'Get Products by Warehouses',
    description: 'Get products filtered by specific warehouses (e.g., "IL,KS")',
    props: {
        sku: pieces_framework_1.Property.ShortText({
            displayName: 'SKU',
            description: 'Product SKU to filter warehouses for',
            required: true,
            defaultValue: 'B00760003',
        }),
        warehouses: pieces_framework_1.Property.ShortText({
            displayName: 'Warehouse Codes',
            description: 'Warehouse abbreviations (e.g., "IL,KS" for Illinois and Kansas)',
            required: true,
            defaultValue: 'IL,KS',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getProductsByWarehouses(propsValue.sku, propsValue.warehouses);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch products for SKU "${propsValue.sku}" in warehouses "${propsValue.warehouses}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-products-by-warehouses.js.map