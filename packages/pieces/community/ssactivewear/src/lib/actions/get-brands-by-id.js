"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBrandsByIdAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getBrandsByIdAction = (0, pieces_framework_1.createAction)({
    name: 'get_brands_by_id',
    displayName: 'Get Brands by ID',
    description: 'Get specific brands by brand ID (supports multiple brand IDs, comma-separated)',
    props: {
        brandIds: pieces_framework_1.Property.ShortText({
            displayName: 'Brand IDs',
            description: 'Brand IDs to retrieve (e.g., "31" or "31,32,33" for multiple)',
            required: true,
            defaultValue: '31',
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.getBrandsById(propsValue.brandIds);
                return result;
            }
            catch (error) {
                throw new Error(`Unable to fetch brands for IDs "${propsValue.brandIds}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-brands-by-id.js.map