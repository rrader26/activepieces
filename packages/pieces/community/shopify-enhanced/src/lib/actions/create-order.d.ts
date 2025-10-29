export declare const createOrderAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    productId: import("@activepieces/pieces-framework").NumberProperty<false>;
    variantId: import("@activepieces/pieces-framework").NumberProperty<false>;
    title: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    quantity: import("@activepieces/pieces-framework").NumberProperty<false>;
    price: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    customerId: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    email: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    sendReceipt: import("@activepieces/pieces-framework").CheckboxProperty<false>;
    sendFulfillmentReceipt: import("@activepieces/pieces-framework").CheckboxProperty<false>;
    tags: import("@activepieces/pieces-framework").ShortTextProperty<false>;
}>;
