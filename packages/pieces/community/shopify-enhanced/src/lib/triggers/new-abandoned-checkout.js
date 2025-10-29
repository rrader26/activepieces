"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newAbandonedCheckout = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const common_1 = require("../common");
const __1 = require("../..");
exports.newAbandonedCheckout = (0, pieces_framework_1.createTrigger)({
    name: 'new_abandoned_checkout',
    auth: __1.shopifyAuth,
    displayName: 'New Abandoned Checkout',
    description: 'Triggers when a checkout is abandoned.',
    props: {},
    sampleData: {},
    type: pieces_framework_1.TriggerStrategy.POLLING,
    onEnable(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue, store }) {
            yield pieces_common_1.pollingHelper.onEnable(polling, { auth, propsValue, store });
        });
    },
    onDisable(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue, store }) {
            yield pieces_common_1.pollingHelper.onEnable(polling, { auth, propsValue, store });
        });
    },
    run(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue, store, files }) {
            return yield pieces_common_1.pollingHelper.poll(polling, { auth, propsValue, store, files });
        });
    },
    test(_a) {
        return tslib_1.__awaiter(this, arguments, void 0, function* ({ auth, propsValue, store, files }) {
            return yield pieces_common_1.pollingHelper.test(polling, { auth, propsValue, store, files });
        });
    },
});
const polling = {
    strategy: pieces_common_1.DedupeStrategy.LAST_ITEM,
    items: (_a) => tslib_1.__awaiter(void 0, [_a], void 0, function* ({ auth, lastItemId }) {
        const checkouts = yield (0, common_1.getAbandonedCheckouts)(auth, {
            sinceId: lastItemId,
        });
        return checkouts.map((checkout) => ({
            id: checkout.id,
            data: checkout,
        }));
    }),
};
//# sourceMappingURL=new-abandoned-checkout.js.map