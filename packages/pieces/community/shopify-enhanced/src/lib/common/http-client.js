"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBaseUrl = getBaseUrl;
exports.sendShopifyRequest = sendShopifyRequest;
const tslib_1 = require("tslib");
const axios_1 = tslib_1.__importDefault(require("axios"));
function getBaseUrl(shopName) {
    return `https://${shopName}.myshopify.com/admin/api/2023-10`;
}
function sendShopifyRequest(request) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        const { url, method, body, queryParams, auth } = request;
        const baseUrl = getBaseUrl(auth.shopName);
        const fullUrl = `${baseUrl}${url}`;
        try {
            const response = yield (0, axios_1.default)({
                method,
                url: fullUrl,
                data: body,
                params: queryParams,
                headers: {
                    'X-Shopify-Access-Token': auth.adminToken,
                    'Content-Type': 'application/json',
                },
            });
            return {
                body: response.data,
                headers: response.headers,
                status: response.status,
            };
        }
        catch (error) {
            if (error.response) {
                throw new Error(`Shopify API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
            }
            throw new Error(`Network Error: ${error.message}`);
        }
    });
}
//# sourceMappingURL=http-client.js.map