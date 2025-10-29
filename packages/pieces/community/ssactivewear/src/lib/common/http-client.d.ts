import { SSActiveWearAuth, SSActiveWearProduct, SSActiveWearCategory, SSActiveWearStyle, SSActiveWearBrand, SSActiveWearInventory } from './types';
export declare class SSActiveWearClient {
    private auth;
    private baseUrl;
    constructor(auth: SSActiveWearAuth);
    private makeRequest;
    testConnection(): Promise<boolean>;
    getProducts(): Promise<SSActiveWearProduct[]>;
    getProduct(sku: string): Promise<SSActiveWearProduct>;
    getCategories(): Promise<SSActiveWearCategory[]>;
    getCategoriesById(categoryIds: string): Promise<SSActiveWearCategory[]>;
    getCategoriesWithFields(fields: string): Promise<SSActiveWearCategory[]>;
    getStyles(): Promise<SSActiveWearStyle[]>;
    getStylesById(identifiers: string): Promise<SSActiveWearStyle[]>;
    searchStyles(searchTerm: string): Promise<SSActiveWearStyle[]>;
    getStylesByStyleId(styleIds: string): Promise<SSActiveWearStyle[]>;
    getStylesByPartNumber(partNumbers: string): Promise<SSActiveWearStyle[]>;
    getStylesWithFields(fields: string): Promise<SSActiveWearStyle[]>;
    getBrands(): Promise<SSActiveWearBrand[]>;
    getBrandsById(brandIds: string): Promise<SSActiveWearBrand[]>;
    getProductsByStyle(styles: string): Promise<SSActiveWearProduct[]>;
    getProductsByStyleId(styleIds: string): Promise<SSActiveWearProduct[]>;
    getProductsByPartNumber(partNumbers: string): Promise<SSActiveWearProduct[]>;
    getProductsByIdentifiers(identifiers: string): Promise<SSActiveWearProduct[]>;
    getProductsByWarehouses(sku: string, warehouses: string): Promise<SSActiveWearProduct[]>;
    getProductsWithFields(sku: string, fields: string): Promise<SSActiveWearProduct[]>;
    getInventory(sku: string): Promise<SSActiveWearInventory>;
}
//# sourceMappingURL=http-client.d.ts.map