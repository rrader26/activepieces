"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSActiveWearClient = void 0;
const tslib_1 = require("tslib");
const pieces_common_1 = require("@activepieces/pieces-common");
const axios_1 = tslib_1.__importDefault(require("axios"));
class SSActiveWearClient {
    constructor(auth) {
        this.auth = auth;
        this.baseUrl = 'https://api.ssactivewear.com/V2';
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
                    auth: {
                        username: this.auth.accountNumber,
                        password: this.auth.apiKey,
                    },
                    data,
                    params,
                    maxContentLength: 50 * 1024 * 1024, // 50MB limit
                    maxBodyLength: 50 * 1024 * 1024, // 50MB limit
                    timeout: 30000, // 30 second timeout
                });
                return response.data;
            }
            catch (error) {
                if (error.code === 'ECONNABORTED') {
                    throw new Error('SSActiveWear API Error: Request timeout - response too large. Try using smaller page sizes.');
                }
                if (error.response) {
                    throw new Error(`SSActiveWear API Error: ${error.response.status} - ${((_a = error.response.data) === null || _a === void 0 ? void 0 : _a.message) || error.message}`);
                }
                throw new Error(`SSActiveWear API Error: ${error.message}`);
            }
        });
    }
    // Test the connection
    testConnection() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            try {
                yield this.makeRequest(pieces_common_1.HttpMethod.GET, '/Categories');
                return true;
            }
            catch (_a) {
                return false;
            }
        });
    }
    // Get all products (WARNING: This returns ALL products - use with caution)
    getProducts() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products/');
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
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/categories/');
        });
    }
    // Get specific categories by ID
    getCategoriesById(categoryIds) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/categories/${categoryIds}`);
        });
    }
    // Get categories with specific fields
    getCategoriesWithFields(fields) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/categories/', undefined, {
                fields: fields,
            });
        });
    }
    // Get all styles
    getStyles() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/styles/');
        });
    }
    // Get specific styles by identifier
    getStylesById(identifiers) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/styles/${identifiers}`);
        });
    }
    // Search styles
    searchStyles(searchTerm) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/styles/', undefined, {
                search: searchTerm,
            });
        });
    }
    // Get styles by style ID
    getStylesByStyleId(styleIds) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/styles/', undefined, {
                styleid: styleIds,
            });
        });
    }
    // Get styles by part number
    getStylesByPartNumber(partNumbers) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/styles/', undefined, {
                partnumber: partNumbers,
            });
        });
    }
    // Get styles with specific fields
    getStylesWithFields(fields) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/styles/', undefined, {
                fields: fields,
            });
        });
    }
    // Get all brands
    getBrands() {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/Brands/');
        });
    }
    // Get specific brands by ID
    getBrandsById(brandIds) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/Brands/${brandIds}`);
        });
    }
    // Filter products by style (supports multiple styles, comma-separated)
    getProductsByStyle(styles) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products/', undefined, {
                style: styles,
            });
        });
    }
    // Filter products by style ID (supports multiple style IDs, comma-separated)
    getProductsByStyleId(styleIds) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products/', undefined, {
                styleid: styleIds,
            });
        });
    }
    // Filter products by part number (supports multiple part numbers, comma-separated)
    getProductsByPartNumber(partNumbers) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, '/products/', undefined, {
                partnumber: partNumbers,
            });
        });
    }
    // Get specific products by SKU/GTIN/YourSku (supports multiple identifiers, comma-separated)
    getProductsByIdentifiers(identifiers) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/products/${identifiers}`);
        });
    }
    // Filter products by warehouses
    getProductsByWarehouses(sku, warehouses) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/products/${sku}`, undefined, {
                Warehouses: warehouses,
            });
        });
    }
    // Filter specific fields in response
    getProductsWithFields(sku, fields) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/products/${sku}`, undefined, {
                fields: fields,
            });
        });
    }
    // Get inventory levels for a product
    getInventory(sku) {
        return tslib_1.__awaiter(this, void 0, void 0, function* () {
            return this.makeRequest(pieces_common_1.HttpMethod.GET, `/inventory/${sku}`);
        });
    }
}
exports.SSActiveWearClient = SSActiveWearClient;
//# sourceMappingURL=http-client.js.map