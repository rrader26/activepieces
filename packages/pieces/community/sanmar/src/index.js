"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanMar = exports.sanMarAuth = exports.SanMarClient = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const shared_1 = require("@activepieces/shared");
const get_brands_1 = require("./lib/actions/get-brands");
const get_categories_1 = require("./lib/actions/get-categories");
const get_inventory_1 = require("./lib/actions/get-inventory");
const get_product_1 = require("./lib/actions/get-product");
const get_products_1 = require("./lib/actions/get-products");
const search_products_1 = require("./lib/actions/search-products");
// Export custom SanMar client for advanced usage
var common_1 = require("./lib/common");
Object.defineProperty(exports, "SanMarClient", { enumerable: true, get: function () { return common_1.SanMarClient; } });
tslib_1.__exportStar(require("./lib/common"), exports);
const markdown = `
**SanMar Customer Number**:

Your SanMar customer number (integer value).

**SanMar Username & Password**:

Use your SanMar.com account credentials for authentication.
`;
exports.sanMarAuth = pieces_framework_1.PieceAuth.CustomAuth({
    description: markdown,
    required: true,
    props: {
        customerNumber: pieces_framework_1.Property.Number({
            displayName: 'SanMar Customer Number',
            required: true,
        }),
        username: pieces_framework_1.Property.ShortText({
            displayName: 'SanMar Username',
            required: true,
        }),
        password: pieces_framework_1.PieceAuth.SecretText({
            displayName: 'SanMar Password',
            required: true,
        }),
    },
    validate: (_a) => tslib_1.__awaiter(void 0, [_a], void 0, function* ({ auth }) {
        try {
            const { SanMarClient } = yield Promise.resolve().then(() => tslib_1.__importStar(require('./lib/common')));
            const client = new SanMarClient(auth);
            const isConnected = yield client.testConnection();
            if (isConnected) {
                return { valid: true };
            }
            else {
                return { valid: false, error: 'Invalid credentials or API key' };
            }
        }
        catch (e) {
            return { valid: false, error: 'Invalid credentials or API key' };
        }
    }),
});
const sanMar = (0, pieces_framework_1.createPiece)({
    displayName: 'SanMar',
    description: 'SanMar supplier integration for product and inventory management',
    logoUrl: 'https://cdn.activepieces.com/pieces/sanmar.png',
    authors: ["custom"],
    categories: [shared_1.PieceCategory.COMMERCE],
    minimumSupportedRelease: '0.30.0',
    auth: exports.sanMarAuth,
    actions: [
        get_products_1.getProductsAction,
        get_product_1.getProductAction,
        search_products_1.searchProductsAction,
        get_categories_1.getCategoriesAction,
        get_brands_1.getBrandsAction,
        get_inventory_1.getInventoryAction,
        (0, pieces_common_1.createCustomApiCallAction)({
            baseUrl: () => 'https://api.sanmar.com/v1',
            auth: exports.sanMarAuth,
            authMapping: (auth) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                const typedAuth = auth;
                return {
                    'SanMarCustomerNumber': typedAuth.customerNumber.toString(),
                    'SanMarUserName': typedAuth.username,
                    'SanMarUserPassword': typedAuth.password,
                };
            }),
        }),
    ],
    triggers: [],
});
exports.sanMar = sanMar;
exports.default = sanMar;
//# sourceMappingURL=index.js.map