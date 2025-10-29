"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductVariantAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getProductVariantAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_product_variant',
    displayName: 'Get Product Variant',
    description: `Get a product variant.`,
    props: {
        id: pieces_framework_1.Property.ShortText({
            displayName: 'Product Variant',
            description: 'The ID of the product variant.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { id } = propsValue;
            return yield (0, common_1.getProductVariant)(+id, auth);
        });
    },
});
//# sourceMappingURL=get-product-variant.js.map