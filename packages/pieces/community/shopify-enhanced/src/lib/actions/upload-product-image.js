"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadProductImageAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.uploadProductImageAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'upload_product_image',
    displayName: 'Upload Product Image',
    description: 'Upload a new product image.',
    props: {
        id: pieces_framework_1.Property.ShortText({
            displayName: 'Product',
            description: 'The ID of the product.',
            required: true,
        }),
        image: pieces_framework_1.Property.File({
            displayName: 'Image',
            description: 'The public URL or the base64 image to use',
            required: true,
        }),
        position: pieces_framework_1.Property.Number({
            displayName: 'Position',
            description: '1 makes it the main image.',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { id, image, position } = propsValue;
            return yield (0, common_1.createProductImage)(+id, { attachment: image.base64, position }, auth);
        });
    },
});
//# sourceMappingURL=upload-product-image.js.map