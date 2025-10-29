import { ShopifyProductStatuses } from '../common/types';
export declare const updateProductAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    id: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    title: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    bodyHtml: import("@activepieces/pieces-framework").LongTextProperty<false>;
    productType: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    productImage: import("@activepieces/pieces-framework").FileProperty<false>;
    status: import("@activepieces/pieces-framework").StaticDropdownProperty<ShopifyProductStatuses, true>;
    vendor: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    tags: import("@activepieces/pieces-framework").ShortTextProperty<false>;
}>;
