"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getProductAction = (0, pieces_framework_1.createAction)({
    name: 'get_product',
    displayName: 'Get Product',
    description: 'Get a specific product by SKU from SSActiveWear',
    props: {
        sku: pieces_framework_1.Property.ShortText({
            displayName: 'SKU',
            description: 'Product SKU',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            const product = yield client.getProduct(propsValue.sku);
            return product;
        });
    },
});
//# sourceMappingURL=get-product.js.map