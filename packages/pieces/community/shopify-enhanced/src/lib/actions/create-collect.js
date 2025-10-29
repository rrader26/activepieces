"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCollectAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.createCollectAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'create_collect',
    displayName: 'Create Collect',
    description: `Add a product to a collection.`,
    props: {
        id: pieces_framework_1.Property.Number({
            displayName: 'Product',
            description: 'The ID of the product.',
            required: true,
        }),
        collectionId: pieces_framework_1.Property.Number({
            displayName: 'Collection',
            description: 'The ID of the collection.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { id, collectionId } = propsValue;
            return yield (0, common_1.createCollect)({
                product_id: id,
                collection_id: collectionId,
            }, auth);
        });
    },
});
//# sourceMappingURL=create-collect.js.map