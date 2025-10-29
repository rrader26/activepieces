"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shopify = exports.shopifyAuth = exports.ShopifyClient = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const pieces_framework_1 = require("@activepieces/pieces-framework");
const shared_1 = require("@activepieces/shared");
const adjust_inventory_level_1 = require("./lib/actions/adjust-inventory-level");
const cancel_order_1 = require("./lib/actions/cancel-order");
const close_order_1 = require("./lib/actions/close-order");
const create_collect_1 = require("./lib/actions/create-collect");
const create_customer_1 = require("./lib/actions/create-customer");
const create_draft_order_1 = require("./lib/actions/create-draft-order");
const create_fulfillment_event_1 = require("./lib/actions/create-fulfillment-event");
const create_order_1 = require("./lib/actions/create-order");
const create_product_1 = require("./lib/actions/create-product");
const create_transaction_1 = require("./lib/actions/create-transaction");
const get_asset_1 = require("./lib/actions/get-asset");
const get_customer_1 = require("./lib/actions/get-customer");
const get_customers_1 = require("./lib/actions/get-customers");
const get_customer_orders_1 = require("./lib/actions/get-customer-orders");
const get_fulfillment_1 = require("./lib/actions/get-fulfillment");
const get_fulfillments_1 = require("./lib/actions/get-fulfillments");
const get_locations_1 = require("./lib/actions/get-locations");
const get_product_1 = require("./lib/actions/get-product");
const get_product_variant_1 = require("./lib/actions/get-product-variant");
const get_products_1 = require("./lib/actions/get-products");
const get_transaction_1 = require("./lib/actions/get-transaction");
const get_transactions_1 = require("./lib/actions/get-transactions");
const update_customer_1 = require("./lib/actions/update-customer");
const update_order_1 = require("./lib/actions/update-order");
const update_product_1 = require("./lib/actions/update-product");
const update_product_variant_1 = require("./lib/actions/update-product-variant");
const upload_product_image_1 = require("./lib/actions/upload-product-image");
const create_collection_1 = require("./lib/actions/create-collection");
const add_product_to_collection_1 = require("./lib/actions/add-product-to-collection");
const get_collections_1 = require("./lib/actions/get-collections");
const common_1 = require("./lib/common");
const new_abandoned_checkout_1 = require("./lib/triggers/new-abandoned-checkout");
const new_cancelled_order_1 = require("./lib/triggers/new-cancelled-order");
const new_customer_1 = require("./lib/triggers/new-customer");
const new_order_1 = require("./lib/triggers/new-order");
const new_paid_order_1 = require("./lib/triggers/new-paid-order");
const updated_product_1 = require("./lib/triggers/updated-product");
const updated_product_variant_1 = require("./lib/triggers/updated-product-variant");
// Export custom Shopify client for advanced usage
var shopify_client_1 = require("./lib/common/shopify-client");
Object.defineProperty(exports, "ShopifyClient", { enumerable: true, get: function () { return shopify_client_1.ShopifyClient; } });
tslib_1.__exportStar(require("./lib/common"), exports);
const markdown = `
**Shop Name**:

You can find your shop name in the url For example, if the URL is \`https://example.myshopify.com/admin\`, then your shop name is **example**.

**Admin Token**:

1. Login to your Shopify account
2. Go to Settings -> Apps
3. Click on Develop apps
4. Create an App
5. Fill the app name
6. Click on Configure Admin API Scopes (Select the following scopes 'read_orders', 'write_orders', 'write_customers', 'read_customers', 'write_products', 'read_products', 'write_draft_orders', 'read_draft_orders')
7. Click on Install app
8. Copy the Admin Access Token
`;
exports.shopifyAuth = pieces_framework_1.PieceAuth.CustomAuth({
    description: markdown,
    required: true,
    props: {
        shopName: pieces_framework_1.Property.ShortText({
            displayName: 'Shop Name',
            required: true,
        }),
        adminToken: pieces_framework_1.PieceAuth.SecretText({
            displayName: 'Admin Token',
            required: true,
        }),
    },
    validate: (_a) => tslib_1.__awaiter(void 0, [_a], void 0, function* ({ auth }) {
        try {
            yield (0, common_1.sendShopifyRequest)({
                auth,
                method: pieces_common_1.HttpMethod.GET,
                url: '/shop.json',
            });
            return {
                valid: true,
            };
        }
        catch (e) {
            return {
                valid: false,
                error: 'Invalid Shop Name or Admin Token',
            };
        }
    }),
});
const shopify = (0, pieces_framework_1.createPiece)({
    displayName: 'Shopify Enhanced',
    description: 'Ecommerce platform for online stores with enhanced functionality',
    logoUrl: 'https://cdn.activepieces.com/pieces/shopify.png',
    authors: ["kishanprmr", "MoShizzle", "AbdulTheActivePiecer", "khaledmashaly", "abuaboud", "ikus060", "custom"],
    categories: [shared_1.PieceCategory.COMMERCE],
    minimumSupportedRelease: '0.30.0',
    auth: exports.shopifyAuth,
    actions: [
        adjust_inventory_level_1.adjustInventoryLevelAction,
        cancel_order_1.cancelOrderAction,
        close_order_1.closeOrderAction,
        create_collect_1.createCollectAction,
        create_customer_1.createCustomerAction,
        create_draft_order_1.createDraftOrderAction,
        create_fulfillment_event_1.createFulfillmentEventAction,
        create_order_1.createOrderAction,
        create_product_1.createProductAction,
        create_transaction_1.createTransactionAction,
        get_asset_1.getAssetAction,
        get_customer_1.getCustomerAction,
        get_customers_1.getCustomersAction,
        get_customer_orders_1.getCustomerOrdersAction,
        get_fulfillment_1.getFulfillmentAction,
        get_fulfillments_1.getFulfillmentsAction,
        get_locations_1.getLocationsAction,
        get_product_1.getProductAction,
        get_product_variant_1.getProductVariantAction,
        get_products_1.getProductsAction,
        get_transaction_1.getTransactionAction,
        get_transactions_1.getTransactionsAction,
        update_customer_1.updateCustomerAction,
        update_order_1.updateOrderAction,
        update_product_1.updateProductAction,
        update_product_variant_1.updateProductVariantAction,
        upload_product_image_1.uploadProductImageAction,
        create_collection_1.createCollectionAction,
        add_product_to_collection_1.addProductToCollectionAction,
        get_collections_1.getCollectionsAction,
        (0, pieces_common_1.createCustomApiCallAction)({
            baseUrl: (auth) => {
                return (0, common_1.getBaseUrl)(auth.shopName);
            },
            auth: exports.shopifyAuth,
            authMapping: (auth) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                const typedAuth = auth;
                return {
                    'X-Shopify-Access-Token': typedAuth.adminToken,
                };
            }),
        }),
    ],
    triggers: [
        new_abandoned_checkout_1.newAbandonedCheckout,
        new_cancelled_order_1.newCancelledOrder,
        new_customer_1.newCustomer,
        new_order_1.newOrder,
        updated_product_1.updatedProduct,
        updated_product_variant_1.updatedProductVariant,
        new_paid_order_1.newPaidOrder,
    ],
});
exports.shopify = shopify;
exports.default = shopify;
//# sourceMappingURL=index.js.map