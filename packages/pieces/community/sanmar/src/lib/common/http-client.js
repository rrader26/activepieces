"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SanMarClient = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const axios_1 = tslib_1.__importDefault(require("axios"));
class SanMarClient {
    constructor(auth) {
        this.auth = auth;
        this.baseUrl = 'https://api.sanmar.com/v1';
    }
    makeRequest(method, endpoint, data, params) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            var _a;
            try {
                const response = yield (0, axios_1.default)({
                    method,
                    url: `${this.baseUrl}${endpoint}`,
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    data: Object.assign(Object.assign({}, data), { SanMarCustomerNumber: this.auth.customerNumber, SanMarUserName: this.auth.username, SanMarUserPassword: this.auth.password }),
                    params,
                });
                return response.data;
            }
            catch (error) {
                if (error.response) {
                    throw new Error(`SanMar API Error: ${error.response.status} - ${((_a = error.response.data) === null || _a === void 0 ? void 0 : _a.message) || error.message}`);
                }
                throw new Error(`SanMar API Error: ${error.message}`);
            }
        });
    }
    // Test the connection
    testConnection() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            try {
                yield this.makeRequest(pieces_common_1.HttpMethod.GET, '/health');
                return true;
            }
            catch (_a) {
                return false;
            }
        });
    }
    // Get all products with pagination
    getProducts() {
        return tslib_1.__awaiter(this, arguments, void 0, function* (page = 1, perPage = 50) {
            const params = {
                page,
                per_page: perPage,
            };
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products', undefined, params);
        });
    }
    // Get a specific product by SKU
    getProduct(sku) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/products/${sku}`);
        });
    }
    // Get all categories
    getCategories() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/categories');
        });
    }
    // Get all brands
    getBrands() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/brands');
        });
    }
    // Search products
    searchProducts(query_1) {
        return tslib_1.__awaiter(this, arguments, void 0, function* (query, page = 1, perPage = 50) {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products/search', undefined, {
                q: query,
                page,
                per_page: perPage,
            });
        });
    }
    // Get products by category
    getProductsByCategory(categoryId_1) {
        return tslib_1.__awaiter(this, arguments, void 0, function* (categoryId, page = 1, perPage = 50) {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/categories/${categoryId}/products`, undefined, {
                page,
                per_page: perPage,
            });
        });
    }
    // Get products by brand
    getProductsByBrand(brandId_1) {
        return tslib_1.__awaiter(this, arguments, void 0, function* (brandId, page = 1, perPage = 50) {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/brands/${brandId}/products`, undefined, {
                page,
                per_page: perPage,
            });
        });
    }
    // Get inventory levels for a product
    getInventory(sku) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/products/${sku}/inventory`);
        });
    }
    // Get bulk inventory levels
    getBulkInventory(skus) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.POST, '/inventory/bulk', { skus });
        });
    }
}
exports.SanMarClient = SanMarClient;
//# sourceMappingURL=http-client.js.map