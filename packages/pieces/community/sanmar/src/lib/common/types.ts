import { Static, Type } from '@sinclair/typebox';

export const SanMarAuth = Type.Object({
  customerNumber: Type.Number({
    displayName: 'SanMar Customer Number',
    description: 'Your SanMar customer number',
    required: true,
  }),
  username: Type.String({
    displayName: 'SanMar Username',
    description: 'Your SanMar.com username',
    required: true,
  }),
  password: Type.String({
    displayName: 'SanMar Password',
    description: 'Your SanMar.com password',
    required: true,
  }),
});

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
