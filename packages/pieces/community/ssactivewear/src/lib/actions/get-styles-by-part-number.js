"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStylesByPartNumberAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getStylesByPartNumberAction = (0, pieces_framework_1.createAction)({
    name: 'get_styles_by_part_number',
    displayName: 'Get Styles by Part Number',
    description: 'Get styles by part number (supports multiple part numbers, comma-separated)',
    props: {
        partNumbers: pieces_framework_1.Property.ShortText({
            displayName: 'Part Numbers',
            description: 'Part numbers to retrieve (e.g., "00760" or "00760,00761" for multiple)',
            required: true,
            defaultValue: '00760',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getStylesByPartNumber(propsValue.partNumbers);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch styles for part numbers "${propsValue.partNumbers}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-styles-by-part-number.js.map