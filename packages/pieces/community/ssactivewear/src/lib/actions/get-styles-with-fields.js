"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStylesWithFieldsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getStylesWithFieldsAction = (0, pieces_framework_1.createAction)({
    name: 'get_styles_with_fields',
    displayName: 'Get Styles with Specific Fields',
    description: 'Get styles with only specific fields to reduce response size',
    props: {
        fields: pieces_framework_1.Property.ShortText({
            displayName: 'Fields',
            description: 'Comma-separated list of fields to return (e.g., "BrandName,Name,Title")',
            required: true,
            defaultValue: 'BrandName,Name,Title',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getStylesWithFields(propsValue.fields);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch styles with fields "${propsValue.fields}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-styles-with-fields.js.map