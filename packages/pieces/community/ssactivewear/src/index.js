"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ssActiveWear = exports.ssActiveWearAuth = exports.SSActiveWearClient = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const shared_1 = require("@activepieces/shared");
const get_brands_1 = require("./lib/actions/get-brands");
const get_brands_by_id_1 = require("./lib/actions/get-brands-by-id");
const get_categories_1 = require("./lib/actions/get-categories");
const get_categories_by_id_1 = require("./lib/actions/get-categories-by-id");
const get_categories_with_fields_1 = require("./lib/actions/get-categories-with-fields");
const get_inventory_1 = require("./lib/actions/get-inventory");
const get_product_1 = require("./lib/actions/get-product");
const get_products_1 = require("./lib/actions/get-products");
const get_sample_products_1 = require("./lib/actions/get-sample-products");
const get_products_by_style_id_1 = require("./lib/actions/get-products-by-style-id");
const get_products_by_part_number_1 = require("./lib/actions/get-products-by-part-number");
const get_products_by_warehouses_1 = require("./lib/actions/get-products-by-warehouses");
const get_products_with_fields_1 = require("./lib/actions/get-products-with-fields");
const get_styles_1 = require("./lib/actions/get-styles");
const get_sample_styles_1 = require("./lib/actions/get-sample-styles");
const get_styles_by_id_1 = require("./lib/actions/get-styles-by-id");
const get_styles_by_style_id_1 = require("./lib/actions/get-styles-by-style-id");
const get_styles_by_part_number_1 = require("./lib/actions/get-styles-by-part-number");
const get_styles_with_fields_1 = require("./lib/actions/get-styles-with-fields");
const search_products_1 = require("./lib/actions/search-products");
const search_styles_1 = require("./lib/actions/search-styles");
// Export custom SSActiveWear client for advanced usage
var common_1 = require("./lib/common");
Object.defineProperty(exports, "SSActiveWearClient", { enumerable: true, get: function () { return common_1.SSActiveWearClient; } });
tslib_1.__exportStar(require("./lib/common"), exports);
const markdown = `
**API Key**:

1. Login to your SSActiveWear account
2. Go to Account Settings -> API Access
3. Generate a new API key
4. Copy the API key

**Account Number**:

Your SSActiveWear account number (this is your username/account identifier).
`;
exports.ssActiveWearAuth = pieces_framework_1.PieceAuth.CustomAuth({
    description: markdown,
    required: true,
    props: {
        apiKey: pieces_framework_1.PieceAuth.SecretText({
            displayName: 'API Key',
            required: true,
        }),
        accountNumber: pieces_framework_1.Property.ShortText({
            displayName: 'Account Number',
            required: true,
        }),
    },
    validate: (_a) => tslib_1.__awaiter(void 0, [_a], void 0, function* ({ auth }) {
        try {
            const { SSActiveWearClient } = yield Promise.resolve().then(() => tslib_1.__importStar(require('./lib/common')));
            const client = new SSActiveWearClient(auth);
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
const ssActiveWear = (0, pieces_framework_1.createPiece)({
    displayName: 'SSActiveWear',
    description: 'SSActiveWear supplier integration for product and inventory management',
    logoUrl: 'https://cdn.activepieces.com/pieces/ssactivewear.png',
    authors: ["custom"],
    categories: [shared_1.PieceCategory.COMMERCE],
    minimumSupportedRelease: '0.30.0',
    auth: exports.ssActiveWearAuth,
    actions: [
        // Products
        get_sample_products_1.getSampleProductsAction,
        get_product_1.getProductAction,
        get_products_1.getProductsAction,
        search_products_1.searchProductsAction,
        get_products_by_style_id_1.getProductsByStyleIdAction,
        get_products_by_part_number_1.getProductsByPartNumberAction,
        get_products_by_warehouses_1.getProductsByWarehousesAction,
        get_products_with_fields_1.getProductsWithFieldsAction,
        // Styles
        get_sample_styles_1.getSampleStylesAction,
        get_styles_1.getStylesAction,
        get_styles_by_id_1.getStylesByIdAction,
        get_styles_by_style_id_1.getStylesByStyleIdAction,
        get_styles_by_part_number_1.getStylesByPartNumberAction,
        get_styles_with_fields_1.getStylesWithFieldsAction,
        search_styles_1.searchStylesAction,
        // Categories
        get_categories_1.getCategoriesAction,
        get_categories_by_id_1.getCategoriesByIdAction,
        get_categories_with_fields_1.getCategoriesWithFieldsAction,
        // Brands
        get_brands_1.getBrandsAction,
        get_brands_by_id_1.getBrandsByIdAction,
        // Inventory
        get_inventory_1.getInventoryAction,
        (0, pieces_common_1.createCustomApiCallAction)({
            baseUrl: () => 'https://api.ssactivewear.com/V2',
            auth: exports.ssActiveWearAuth,
            authMapping: (auth) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                const typedAuth = auth;
                return {
                    'X-Username': typedAuth.accountNumber,
                    'X-Password': typedAuth.apiKey,
                };
            }),
        }),
    ],
    triggers: [],
});
exports.ssActiveWear = ssActiveWear;
exports.default = ssActiveWear;
//# sourceMappingURL=index.js.map