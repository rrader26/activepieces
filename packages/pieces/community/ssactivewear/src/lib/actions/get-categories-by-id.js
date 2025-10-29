"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategoriesByIdAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getCategoriesByIdAction = (0, pieces_framework_1.createAction)({
    name: 'get_categories_by_id',
    displayName: 'Get Categories by ID',
    description: 'Get specific categories by category ID (supports multiple IDs, comma-separated)',
    props: {
        categoryIds: pieces_framework_1.Property.ShortText({
            displayName: 'Category IDs',
            description: 'Category IDs to retrieve (e.g., "81" or "81,82,83" for multiple)',
            required: true,
            defaultValue: '81',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getCategoriesById(propsValue.categoryIds);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch categories for IDs "${propsValue.categoryIds}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-categories-by-id.js.map