import { ShopifyTransactionKinds } from '../common/types';
export declare const createTransactionAction: import("@activepieces/pieces-framework").IAction<import("@activepieces/pieces-framework").CustomAuthProperty<{
    shopName: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    adminToken: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>, {
    orderId: import("@activepieces/pieces-framework").NumberProperty<true>;
    kind: import("@activepieces/pieces-framework").DropdownProperty<ShopifyTransactionKinds, true>;
    currency: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    amount: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    authorization: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    parentId: import("@activepieces/pieces-framework").NumberProperty<false>;
    source: import("@activepieces/pieces-framework").ShortTextProperty<false>;
    test: import("@activepieces/pieces-framework").CheckboxProperty<false>;
}>;
