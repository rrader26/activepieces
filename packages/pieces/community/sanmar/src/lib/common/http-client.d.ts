import { SanMarAuth, SanMarProductListResponse, SanMarProduct, SanMarCategory, SanMarBrand } from './types';
export declare class SanMarClient {
    private auth;
    private baseUrl;
    constructor(auth: SanMarAuth);
    private makeRequest;
    testConnection(): Promise<boolean>;
    getProducts(page?: number, perPage?: number): Promise<SanMarProductListResponse>;
    getProduct(sku: string): Promise<SanMarProduct>;
    getCategories(): Promise<SanMarCategory[]>;
    getBrands(): Promise<SanMarBrand[]>;
    searchProducts(query: string, page?: number, perPage?: number): Promise<SanMarProductListResponse>;
    getProductsByCategory(categoryId: string, page?: number, perPage?: number): Promise<SanMarProductListResponse>;
    getProductsByBrand(brandId: string, page?: number, perPage?: number): Promise<SanMarProductListResponse>;
    getInventory(sku: string): Promise<{
        sku: string;
        quantity: number;
        availability: string;
    }>;
    getBulkInventory(skus: string[]): Promise<{
        sku: string;
        quantity: number;
        availability: string;
    }[]>;
}
//# sourceMappingURL=http-client.d.ts.map