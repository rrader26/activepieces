"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategoriesAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getCategoriesAction = (0, pieces_framework_1.createAction)({
    name: 'get_categories',
    displayName: 'Get Categories',
    description: 'Get all product categories from SSActiveWear',
    props: {},
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth }) {
            const client = new common_1.SSActiveWearClient(auth);
            const categories = yield client.getCategories();
            return categories;
        });
    },
});
//# sourceMappingURL=get-categories.js.map