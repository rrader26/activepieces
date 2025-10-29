"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInventoryAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../../lib/common");
exports.getInventoryAction = (0, pieces_framework_1.createAction)({
    name: 'get_inventory',
    displayName: 'Get Inventory',
    description: 'Get inventory levels for a specific product',
    props: {
        sku: pieces_framework_1.Property.ShortText({
            displayName: 'SKU',
            description: 'Product SKU',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const client = new common_1.SSActiveWearClient(auth);
            const inventory = yield client.getInventory(propsValue.sku);
            return inventory;
        });
    },
});
//# sourceMappingURL=get-inventory.js.map