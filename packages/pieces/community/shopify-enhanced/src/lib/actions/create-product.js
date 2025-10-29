"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProductAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
const types_1 = require("../common/types");
exports.createProductAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_product',
    displayName: 'Create Product',
    description: 'Create a new product.',
    props: {
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            required: true,
        }),
        bodyHtml: pieces_framework_1.Property.LongText({
            displayName: 'Description',
            description: 'Product description (supports HTML)',
            required: false,
        }),
        productType: pieces_framework_1.Property.ShortText({
            displayName: 'Product Type',
            description: 'A categorization for the product used for filtering and searching products',
            required: false,
        }),
        productImage: pieces_framework_1.Property.File({
            displayName: 'Product Image',
            description: 'The public URL or the base64 image to use',
            required: false,
        }),
        status: pieces_framework_1.Property.StaticDropdown({
            displayName: 'Status',
            required: true,
            defaultValue: types_1.ShopifyProductStatuses.DRAFT,
            options: {
                options: [
                    {
                        label: 'Active',
                        value: types_1.ShopifyProductStatuses.ACTIVE,
                    },
                    {
                        label: 'Draft',
                        value: types_1.ShopifyProductStatuses.DRAFT,
                    },
                    {
                        label: 'Archived',
                        value: types_1.ShopifyProductStatuses.ARCHIVED,
                    },
                ],
            },
        }),
        vendor: pieces_framework_1.Property.ShortText({
            displayName: 'Vendor',
            required: false,
        }),
        tags: pieces_framework_1.Property.ShortText({
            displayName: 'Tags',
            description: 'A string of comma-separated tags for filtering and search',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { title, bodyHtml, vendor, productType, tags, productImage } = propsValue;
            const images = [];
            if (productImage) {
                images.push({
                    attachment: productImage.base64,
                });
            }
            return yield (0, common_1.createProduct)({
                title,
                body_html: bodyHtml,
                vendor,
                product_type: productType,
                tags,
                images,
            }, auth);
        });
    },
});
//# sourceMappingURL=create-product.js.map