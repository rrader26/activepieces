"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getProductAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_product',
    displayName: 'Get Product',
    description: `Get existing product.`,
    props: {
        id: pieces_framework_1.Property.ShortText({
            displayName: 'Product',
            description: 'The ID of the product.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { id } = propsValue;
            return yield (0, common_1.getProduct)(+id, auth);
        });
    },
});
//# sourceMappingURL=get-product.js.map