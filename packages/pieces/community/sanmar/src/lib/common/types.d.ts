import { Static } from '@sinclair/typebox';
export declare const SanMarAuth: import("@sinclair/typebox").TObject<{
    customerNumber: import("@sinclair/typebox").TNumber;
    username: import("@sinclair/typebox").TString;
    password: import("@sinclair/typebox").TString;
}>;
export type SanMarAuth = Static<typeof SanMarAuth>;
export interface SanMarProduct {
    id: string;
    name: string;
    description?: string;
    sku: string;
    price: number;
    cost: number;
    category: string;
    brand: string;
    color?: string;
    size?: string;
    material?: string;
    weight?: number;
    dimensions?: {
        length: number;
        width: number;
        height: number;
    };
    images?: string[];
    images_alt?: string[];
    availability: 'in_stock' | 'out_of_stock' | 'discontinued';
    inventory_quantity?: number;
    min_order_quantity?: number;
    lead_time_days?: number;
    tags?: string[];
    created_at: string;
    updated_at: string;
}
export interface SanMarProductListResponse {
    products: SanMarProduct[];
    total_count: number;
    page: number;
    per_page: number;
    total_pages: number;
}
export interface SanMarCategory {
    id: string;
    name: string;
    parent_id?: string;
    level: number;
    product_count: number;
}
export interface SanMarBrand {
    id: string;
    name: string;
    description?: string;
    logo_url?: string;
    website?: string;
    product_count: number;
}
//# sourceMappingURL=types.d.ts.map