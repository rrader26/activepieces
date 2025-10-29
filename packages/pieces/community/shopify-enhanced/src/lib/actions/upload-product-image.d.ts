export declare const uploadProductImageAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    id: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    image: import("@activepieces/pieces-framework").FileProperty<true>;
    position: import("@activepieces/pieces-framework").NumberProperty<false>;
}>;
