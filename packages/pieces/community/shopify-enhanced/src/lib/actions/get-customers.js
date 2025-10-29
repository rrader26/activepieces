"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCustomersAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getCustomersAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_customers',
    displayName: 'Get Customers',
    description: `Get an existing customers.`,
    props: {},
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth }) {
            return yield (0, common_1.getCustomers)(auth);
        });
    },
});
//# sourceMappingURL=get-customers.js.map