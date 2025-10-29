export declare const createDraftOrderAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    productId: import("@activepieces/pieces-framework").NumberProperty<false>;
    variantId: import("@activepieces/pieces-framework").NumberProperty<false>;
    title: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    quantity: import("@activepieces/pieces-framework").NumberProperty<false>;
    price: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    customerId: import("@activepieces/pieces-framework").ShortTextProperty<false>;
}>;
