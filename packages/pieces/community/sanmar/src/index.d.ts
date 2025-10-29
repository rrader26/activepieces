export { SanMarClient } from './lib/common';
export * from './lib/common';
export declare const sanMarAuth: import("@activepieces/pieces-framework").CustomAuthProperty<{
    customerNumber: import("@activepieces/pieces-framework").NumberProperty<true>;
    username: import("@activepieces/pieces-framework").ShortTextProperty<true>;
    password: import("@activepieces/pieces-framework").SecretTextProperty<true>;
}>;
declare const sanMar: import("@activepieces/pieces-framework").Piece<import("@activepieces/pieces-framework").BasicAuthProperty | import("@activepieces/pieces-framework").CustomAuthProperty<any> | import("@activepieces/pieces-framework").OAuth2Property<any> | import("@activepieces/pieces-framework").SecretTextProperty<boolean>>;
export { sanMar };
export default sanMar;
//# sourceMappingURL=index.d.ts.map