"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchStylesAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.searchStylesAction = (0, pieces_framework_1.createAction)({
    name: 'search_styles',
    displayName: 'Search Styles',
    description: 'Search styles by search term',
    props: {
        searchTerm: pieces_framework_1.Property.ShortText({
            displayName: 'Search Term',
            description: 'Search term to find styles (e.g., "Gildan", "2000", "Gildan 2000")',
            required: true,
            defaultValue: 'Gildan',
        }),
        limit: pieces_framework_1.Property.Number({
            displayName: 'Limit',
            description: 'Maximum number of styles to return (optional)',
            required: false,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            try {
                const result = yield client.searchStyles(propsValue.searchTerm);
                // Apply client-side limiting if specified
                if (propsValue.limit && propsValue.limit > 0) {
                    return result.slice(0, propsValue.limit);
                }
                return result;
            }
            catch (error) {
                throw new Error(`Unable to search styles for term "${propsValue.searchTerm}". Error: ${error}`);
            }
        });
    },
});
//# sourceMappingURL=search-styles.js.map