"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStylesByStyleIdAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getStylesByStyleIdAction = (0, pieces_framework_1.createAction)({
    name: 'get_styles_by_style_id',
    displayName: 'Get Styles by Style ID',
    description: 'Get styles by style ID (supports multiple style IDs, comma-separated)',
    props: {
        styleIds: pieces_framework_1.Property.ShortText({
            displayName: 'Style IDs',
            description: 'Style IDs to retrieve (e.g., "39" or "39,40,41" for multiple)',
            required: true,
            defaultValue: '39',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getStylesByStyleId(propsValue.styleIds);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch styles for style IDs "${propsValue.styleIds}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-styles-by-style-id.js.map