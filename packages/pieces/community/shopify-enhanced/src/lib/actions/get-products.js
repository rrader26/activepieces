"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getProductsAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_products',
    displayName: 'Get Products',
    description: `Get existing products by title.`,
    props: {
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { title } = propsValue;
            return yield (0, common_1.getProducts)(auth, {
                title,
            });
        });
    },
});
//# sourceMappingURL=get-products.js.map