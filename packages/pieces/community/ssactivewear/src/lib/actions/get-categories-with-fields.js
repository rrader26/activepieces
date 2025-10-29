"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategoriesWithFieldsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getCategoriesWithFieldsAction = (0, pieces_framework_1.createAction)({
    name: 'get_categories_with_fields',
    displayName: 'Get Categories with Specific Fields',
    description: 'Get categories with only specific fields to reduce response size',
    props: {
        fields: pieces_framework_1.Property.ShortText({
            displayName: 'Fields',
            description: 'Comma-separated list of fields to return (e.g., "CategoryID,Name")',
            required: true,
            defaultValue: 'CategoryID,Name',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getCategoriesWithFields(propsValue.fields);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch categories with fields "${propsValue.fields}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-categories-with-fields.js.map