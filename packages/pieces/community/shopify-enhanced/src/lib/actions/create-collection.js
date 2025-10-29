"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCollectionAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
exports.createCollectionAction = (0, pieces_framework_1.createAction)({
    name: 'create_collection',
    displayName: 'Create Collection',
    description: 'Create a new product collection.',
    props: {
        title: pieces_framework_1.Property.ShortText({
            displayName: 'Title',
            description: 'The title of the collection',
            required: true,
        }),
        bodyHtml: pieces_framework_1.Property.LongText({
            displayName: 'Body HTML',
            description: 'The description of the collection',
            required: false,
        }),
        handle: pieces_framework_1.Property.ShortText({
            displayName: 'Handle',
            description: 'The handle of the collection (URL-friendly version of title)',
            required: false,
        }),
        published: pieces_framework_1.Property.Checkbox({
            displayName: 'Published',
            description: 'Whether the collection is published',
            required: false,
            defaultValue: true,
        }),
        sortOrder: pieces_framework_1.Property.StaticDropdown({
            displayName: 'Sort Order',
            description: 'The sort order of the collection',
            required: false,
            options: {
                options: [
                    { label: 'Manual', value: 'manual' },
                    { label: 'Best Selling', value: 'best-selling' },
                    { label: 'Title A-Z', value: 'title-ascending' },
                    { label: 'Title Z-A', value: 'title-descending' },
                    { label: 'Price Low to High', value: 'price-ascending' },
                    { label: 'Price High to Low', value: 'price-descending' },
                    { label: 'Created Date', value: 'created' },
                ],
            },
        }),
        templateSuffix: pieces_framework_1.Property.ShortText({
            displayName: 'Template Suffix',
            description: 'The template suffix for the collection',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const response = yield fetch(`https://${auth.shopName}.myshopify.com/admin/api/2023-10/collections.json`, {
                method: 'POST',
                headers: {
                    'X-Shopify-Access-Token': auth.adminToken,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    collection: propsValue,
                }),
            });
            if (!response.ok) {
                throw new Error(`Failed to create collection: ${response.statusText}`);
            }
            const data = yield response.json();
            return data.collection;
        });
    },
});
//# sourceMappingURL=create-collection.js.map