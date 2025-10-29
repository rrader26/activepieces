export declare const adjustInventoryLevelAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    id: import("@activepieces/pieces-framework").NumberProperty<true>;
    locationId: import("@activepieces/pieces-framework").NumberProperty<true>;
    adjustment: import("@activepieces/pieces-framework").NumberProperty<true>;
}>;
