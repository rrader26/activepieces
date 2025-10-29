"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adjustInventoryLevelAction = void 0;
const tslib_1 = require("tslib");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const __1 = require("../..");
const common_1 = require("../common");
exports.adjustInventoryLevelAction = (0, pieces_framework_1.createAction)({
    auth: __1.shopifyAuth,
    name: 'adjust_inventory_level',
    displayName: 'Adjust Inventory Level',
    description: `Adjust inventory level of an item at a location.`,
    props: {
        id: pieces_framework_1.Property.Number({
            displayName: 'Inventory Item',
            description: 'The ID of the inventory item.',
            required: true,
        }),
        locationId: pieces_framework_1.Property.Number({
            displayName: 'Location',
            description: 'The ID of the location.',
            required: true,
        }),
        adjustment: pieces_framework_1.Property.Number({
            displayName: 'Adjustment',
            description: 'Positive values increase inventory, negative values decrease it.',
            required: true,
        }),
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue }) {
            const { id, locationId, adjustment } = propsValue;
            return yield (0, common_1.adjustInventoryLevel)(id, locationId, adjustment, auth);
        });
    },
});
//# sourceMappingURL=adjust-inventory-level.js.map