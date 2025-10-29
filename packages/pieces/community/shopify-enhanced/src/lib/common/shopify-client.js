"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShopifyClient = void 0;
const tslib_1 = require("tslib");
const index_1 = require("./index");
// Enhanced Shopify client class for advanced usage
class ShopifyClient {
    constructor(auth) {
        this.auth = auth;
    }
    // Test the connection
    testConnection() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            try {
                yield (0, index_1.sendShopifyRequest)({
                    auth: this.auth,
                    method: 'GET',
                    url: '/shop.json',
                });
                return true;
            }
            catch (error) {
                return false;
            }
        });
    }
    // Get shop information
    getShop() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: '/shop.json',
            });
            return response.body;
        });
    }
    // Customer operations
    createCustomer(customer) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'POST',
                url: '/customers.json',
                body: { customer },
            });
            return response.body.customer;
        });
    }
    getCustomer(id) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: `/customers/${id}.json`,
            });
            return response.body.customer;
        });
    }
    getCustomers() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: '/customers.json',
            });
            return response.body.customers;
        });
    }
    updateCustomer(id, customer) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'PUT',
                url: `/customers/${id}.json`,
                body: { customer },
            });
            return response.body.customer;
        });
    }
    // Product operations
    createProduct(product) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'POST',
                url: '/products.json',
                body: { product },
            });
            return response.body.product;
        });
    }
    getProduct(id) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: `/products/${id}.json`,
            });
            return response.body.product;
        });
    }
    getProducts() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: '/products.json',
            });
            return response.body.products;
        });
    }
    updateProduct(id, product) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'PUT',
                url: `/products/${id}.json`,
                body: { product },
            });
            return response.body.product;
        });
    }
    // Order operations
    createOrder(order) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'POST',
                url: '/orders.json',
                body: { order },
            });
            return response.body.order;
        });
    }
    getOrder(id) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: `/orders/${id}.json`,
            });
            return response.body.order;
        });
    }
    getOrders() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'GET',
                url: '/orders.json',
            });
            return response.body.orders;
        });
    }
    updateOrder(id, order) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'PUT',
                url: `/orders/${id}.json`,
                body: { order },
            });
            return response.body.order;
        });
    }
    cancelOrder(id) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'POST',
                url: `/orders/${id}/cancel.json`,
            });
            return response.body.order;
        });
    }
    closeOrder(id) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method: 'POST',
                url: `/orders/${id}/close.json`,
            });
            return response.body.order;
        });
    }
    // Custom API call method
    makeRequest(method, endpoint, data) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            const response = yield (0, index_1.sendShopifyRequest)({
                auth: this.auth,
                method,
                url: endpoint,
                body: data,
            });
            return response.body;
        });
    }
}
exports.ShopifyClient = ShopifyClient;
//# sourceMappingURL=shopify-client.js.map