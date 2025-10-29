"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStylesAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getStylesAction = (0, pieces_framework_1.createAction)({
    name: 'get_styles',
    displayName: 'Get Styles (Filtered)',
    description: 'Get styles using search filtering to avoid large datasets',
    props: {
        searchTerm: pieces_framework_1.Property.ShortText({
            displayName: 'Search Term',
            description: 'Search term to filter styles (e.g., "Gildan", "2000", "Gildan 2000")',
            required: true,
            defaultValue: 'Gildan',
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of styles to return (recommended: 2-50)',
            required: false,
            defaultValue: 10,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                // Use search filtering to get a smaller dataset
                const result = yield client.searchStyles(propsValue.searchTerm);
                // Apply client-side limiting
                const limit = Math.min(propsValue.limit || 10, 100);
                return result.slice(0, limit);
            }
            catch (error) {
                throw new Error(`Unable to fetch styles for search term "${propsValue.searchTerm}". Try a different search term. Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=get-styles.js.map