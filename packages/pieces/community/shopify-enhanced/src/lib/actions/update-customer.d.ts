export declare const updateCustomerAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    customerId: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    email: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    verifiedEmail: import("@activepieces/pieces-framework").CheckboxProperty<false>;
    sendEmailInvite: import("@activepieces/pieces-framework").CheckboxProperty<false>;
    firstName: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    lastName: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    phoneNumber: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    tags: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    acceptsMarketing: import("@activepieces/pieces-framework").CheckboxProperty<false>;
}>;
