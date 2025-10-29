"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAssetAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.getAssetAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'get_asset',
    displayName: 'Get Asset',
    description: `Get a theme's asset.`,
    props: {
        key: pieces_framework_1.Property.ShortText({
            displayName: 'Asset Key',
            required: true,
        }),
        themeId: pieces_framework_1.Property.ShortText({
            displayName: 'Theme',
            description: 'The ID of the theme.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { key, themeId } = propsValue;
            return yield (0, common_1.getAsset)(key, +themeId, auth);
        });
    },
});
//# sourceMappingURL=get-asset.js.map