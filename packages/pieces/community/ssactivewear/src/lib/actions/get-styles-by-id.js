"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStylesByIdAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getStylesByIdAction = (0, pieces_framework_1.createAction)({
    name: 'get_styles_by_id',
    displayName: 'Get Styles by Identifier',
    description: 'Get specific styles by style identifier (supports multiple identifiers, comma-separated)',
    props: {
        identifiers: pieces_framework_1.Property.ShortText({
            displayName: 'Style Identifiers',
            description: 'Style identifiers (StyleID, PartNumber, or BrandName Name) (e.g., "Gildan 5000" or "39,Gildan 5000")',
            required: true,
            defaultValue: 'Gildan 5000',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getStylesById(propsValue.identifiers);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch styles for identifiers "${propsValue.identifiers}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-styles-by-id.js.map