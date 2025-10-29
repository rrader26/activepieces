"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLocationsAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getLocationsAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_locations',
    displayName: 'Get Locations',
    description: `Get locations.`,
    props: {},
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth }) {
            return yield (0, common_1.getLocations)(auth);
        });
    },
});
//# sourceMappingURL=get-locations.js.map