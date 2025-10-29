export declare const updateOrderAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    id: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    email: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    phoneNumber: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    tags: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    note: import("@activepieces/pieces-framework").ShortTextProperty<false>;
}>;
