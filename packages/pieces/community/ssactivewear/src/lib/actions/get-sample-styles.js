"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSampleStylesAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getSampleStylesAction = (0, pieces_framework_1.createAction)({
    name: 'get_sample_styles',
    displayName: 'Get Sample Styles (Recommended)',
    description: 'Get a small sample of styles using specific filters to avoid API timeouts',
    props: {
        searchTerm: pieces_framework_1.Property.ShortText({
            displayName: 'Search Term',
            description: 'Search term to filter styles (e.g., "Gildan", "Bella Canvas", "2000")',
            required: false,
            defaultValue: 'Gildan',
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of styles to return (recommended: 2-10)',
            required: false,
            defaultValue: 5,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.searchStyles(propsValue.searchTerm || 'Gildan');
                // Apply client-side limiting
                const limit = Math.min(propsValue.limit || 5, 50);
                return result.slice(0, limit);
            }
            catch (error) {
                throw new Error(`Unable to fetch styles for search term "${propsValue.searchTerm}". Try a different search term. Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-sample-styles.js.map