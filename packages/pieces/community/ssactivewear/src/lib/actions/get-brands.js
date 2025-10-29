"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBrandsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getBrandsAction = (0, pieces_framework_1.createAction)({
    name: 'get_brands',
    displayName: 'Get Brands',
    description: 'Get all brands from SSActiveWear',
    props: {},
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth }) {
            const client = new common_1.SSActiveWearClient(auth);
            const brands = yield client.getBrands();
            return brands;
        });
    },
});
//# sourceMappingURL=get-brands.js.map