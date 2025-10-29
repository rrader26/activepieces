export { ShopifyClient } from './lib/common/shopify-client';
export * from './lib/common';
export declare const shopifyAuth: import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>;
declare const shopify: import("@activepieces/pieces-framework").Piece<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>>;
export { shopify };
export default shopify;
