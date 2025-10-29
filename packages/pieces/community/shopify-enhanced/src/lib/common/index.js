"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendShopifyRequest = exports.getBaseUrl = void 0;
exports.createCustomer = createCustomer;
exports.getCustomer = getCustomer;
exports.getCustomers = getCustomers;
exports.updateCustomer = updateCustomer;
exports.getCustomerOrders = getCustomerOrders;
exports.getProducts = getProducts;
exports.createProduct = createProduct;
exports.updateProduct = updateProduct;
exports.createDraftOrder = createDraftOrder;
exports.createOrder = createOrder;
exports.updateOrder = updateOrder;
exports.createTransaction = createTransaction;
exports.getTransaction = getTransaction;
exports.getTransactions = getTransactions;
exports.getFulfillments = getFulfillments;
exports.getFulfillment = getFulfillment;
exports.getLocations = getLocations;
exports.createFulfillmentEvent = createFulfillmentEvent;
exports.closeOrder = closeOrder;
exports.cancelOrder = cancelOrder;
exports.adjustInventoryLevel = adjustInventoryLevel;
exports.createCollect = createCollect;
exports.getAsset = getAsset;
exports.getProductVariant = getProductVariant;
exports.getProduct = getProduct;
exports.createProductImage = createProductImage;
exports.getAbandonedCheckouts = getAbandonedCheckouts;
const tslib_1 = require("tslib");
const http_client_1 = require("./http-client");
Object.defineProperty(exports, "sendShopifyRequest", { enumerable: true, get: function () { return http_client_1.sendShopifyRequest; } });
Object.defineProperty(exports, "getBaseUrl", { enumerable: true, get: function () { return http_client_1.getBaseUrl; } });
function createCustomer(customer, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: '/customers.json',
            method: 'POST',
            body: {
                customer,
            },
        });
        return response.body.customer;
    });
}
function getCustomer(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/customers/${id}.json`,
            method: 'GET',
        });
        return response.body.customer;
    });
}
function getCustomers(auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c;
        const queryParams = {};
        let customers = [];
        let hasNextPage = true;
        while (hasNextPage) {
            const response = yield (0, http_client_1.sendShopifyRequest)({
                auth: auth,
                url: `/customers.json`,
                method: 'GET',
                queryParams,
            });
            customers = customers.concat(response.body.customers);
            const linkHeader = (_a = response.headers) === null || _a === void 0 ? void 0 : _a['link'];
            if (linkHeader && typeof linkHeader === 'string' && linkHeader.includes('rel="next"')) {
                // Extract the URL for the next page from the Link header
                const nextLink = (_c = (_b = linkHeader
                    .split(',')
                    .find((s) => s.includes('rel="next"'))) === null || _b === void 0 ? void 0 : _b.match(/<(.*?)>/)) === null || _c === void 0 ? void 0 : _c[1];
                if (nextLink) {
                    queryParams.page_info = new URL(nextLink).searchParams.get('page_info') || '';
                }
                else {
                    hasNextPage = false;
                }
            }
            else {
                hasNextPage = false;
            }
        }
        return customers;
    });
}
function updateCustomer(id, customer, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/customers/${id}.json`,
            method: 'PUT',
            body: {
                customer,
            },
        });
        return response.body.customer;
    });
}
function getCustomerOrders(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/customers/${id}/orders.json`,
            method: 'GET',
        });
        return response.body.orders;
    });
}
function getProducts(auth, search) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c;
        const queryParams = {};
        const { title, createdAtMin, updatedAtMin } = search;
        if (title) {
            queryParams.title = title;
        }
        if (createdAtMin) {
            queryParams.created_at_min = createdAtMin;
        }
        if (updatedAtMin) {
            queryParams.updated_at_min = updatedAtMin;
        }
        let products = [];
        let hasNextPage = true;
        while (hasNextPage) {
            const response = yield (0, http_client_1.sendShopifyRequest)({
                auth: auth,
                url: `/products.json`,
                method: 'GET',
                queryParams,
            });
            products = products.concat(response.body.products);
            const linkHeader = (_a = response.headers) === null || _a === void 0 ? void 0 : _a['link'];
            if (linkHeader && typeof linkHeader === 'string' && linkHeader.includes('rel="next"')) {
                // Extract the URL for the next page from the Link header
                const nextLink = (_c = (_b = linkHeader
                    .split(',')
                    .find((s) => s.includes('rel="next"'))) === null || _b === void 0 ? void 0 : _b.match(/<(.*?)>/)) === null || _c === void 0 ? void 0 : _c[1];
                if (nextLink) {
                    queryParams.page_info = new URL(nextLink).searchParams.get('page_info') || '';
                }
                else {
                    hasNextPage = false;
                }
            }
            else {
                hasNextPage = false;
            }
        }
        return products;
    });
}
function createProduct(product, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/products.json`,
            method: 'POST',
            body: {
                product,
            },
        });
        return response.body.product;
    });
}
function updateProduct(id, product, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/products/${id}.json`,
            method: 'PUT',
            body: {
                product,
            },
        });
        return response.body.product;
    });
}
function createDraftOrder(draftOrder, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/draft_orders.json`,
            method: 'POST',
            body: {
                draft_order: draftOrder,
            },
        });
        return response.body.draft_order;
    });
}
function createOrder(order, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders.json`,
            method: 'POST',
            body: {
                order,
            },
        });
        return response.body.order;
    });
}
function updateOrder(id, order, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${id}.json`,
            method: 'PUT',
            body: {
                order,
            },
        });
        return response.body.order;
    });
}
function createTransaction(orderId, transaction, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/transactions.json`,
            method: 'POST',
            body: {
                transaction,
            },
        });
        return response.body.transaction;
    });
}
function getTransaction(id, orderId, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/transactions/${id}.json`,
            method: 'GET',
        });
        return response.body.transaction;
    });
}
function getTransactions(orderId, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/transactions.json`,
            method: 'GET',
        });
        return response.body.transactions;
    });
}
function getFulfillments(orderId, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/fulfillments.json`,
            method: 'GET',
        });
        return response.body.fulfillments;
    });
}
function getFulfillment(id, orderId, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/fulfillments/${id}.json`,
            method: 'GET',
        });
        return response.body.fulfillment;
    });
}
function getLocations(auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/locations.json`,
            method: 'GET',
        });
        return response.body.locations;
    });
}
function createFulfillmentEvent(id, orderId, event, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${orderId}/fulfillments/${id}/events.json`,
            method: 'POST',
            body: {
                event,
            },
        });
        return response.body
            .fulfillment_event;
    });
}
function closeOrder(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${id}/close.json`,
            method: 'POST',
            body: {},
        });
        return response.body.order;
    });
}
function cancelOrder(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/orders/${id}/cancel.json`,
            method: 'POST',
            body: {},
        });
        return response.body.order;
    });
}
function adjustInventoryLevel(id, locationId, adjustment, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/inventory_levels/adjust.json`,
            method: 'POST',
            body: {
                inventory_item_id: id,
                location_id: locationId,
                available_adjustment: adjustment,
            },
        });
        return response.body.order;
    });
}
function createCollect(collect, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/collects.json`,
            method: 'POST',
            body: {
                collect,
            },
        });
        return response.body.collect;
    });
}
function getAsset(key, themeId, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/themes/${themeId}/assets.json`,
            queryParams: {
                key,
            },
            method: 'GET',
        });
        return response.body.asset;
    });
}
function getProductVariant(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/variants/${id}.json`,
            method: 'GET',
        });
        return response.body.variant;
    });
}
function getProduct(id, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/products/${id}.json`,
            method: 'GET',
        });
        return response.body.product;
    });
}
function createProductImage(id, image, auth) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/products/${id}/images.json`,
            method: 'POST',
            body: {
                image,
            },
        });
        return response.body.image;
    });
}
function getAbandonedCheckouts(auth, search) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const queryParams = {};
        const { sinceId } = search;
        if (sinceId) {
            queryParams.since_id = sinceId;
        }
        const response = yield (0, http_client_1.sendShopifyRequest)({
            auth: auth,
            url: `/checkouts.json`,
            method: 'GET',
            queryParams,
        });
        return response.body.checkouts;
    });
}
//# sourceMappingURL=index.js.map