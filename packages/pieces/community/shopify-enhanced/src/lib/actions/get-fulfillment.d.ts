export declare const getFulfillmentAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    orderId: import("@activepieces/pieces-framework").NumberProperty<true>;
    fulfillmentId: import("@activepieces/pieces-framework").NumberProperty<true>;
}>;
