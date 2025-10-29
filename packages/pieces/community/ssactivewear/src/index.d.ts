export { SSActiveWearClient } from './lib/common';
export * from './lib/common';
export declare const ssActiveWearAuth: import("@activepieces/pieces-framework").CustomAuthProperty<{
    apiKey: import("@activepieces/pieces-framework").SecretTextProperty<true>;
    accountNumber: import("@activepieces/pieces-framework").ShortTextProperty<true>;
}>;
declare const ssActiveWear: import("@activepieces/pieces-framework").Piece<import("@activepieces/pieces-framework").BasicAuthProperty | import("@activepieces/pieces-framework").CustomAuthProperty<any> | import("@activepieces/pieces-framework").OAuth2Property<any> | import("@activepieces/pieces-framework").SecretTextProperty<boolean>>;
export { ssActiveWear };
export default ssActiveWear;
//# sourceMappingURL=index.d.ts.map