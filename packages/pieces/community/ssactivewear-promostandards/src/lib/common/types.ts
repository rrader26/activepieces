import { Static, Type } from '@sinclair/typebox';

export const SSActiveWearPromoStandardsAuth = Type.Object({
  apiKey: Type.String({
    displayName: 'API Key',
    description: 'Your SSActiveWear PromoStandards API key',
    required: true,
  }),
  accountNumber: Type.String({
    displayName: 'Account Number',
    description: 'Your SSActiveWear account number',
    required: true,
  }),
});

export type SSActiveWearPromoStandardsAuth = Static<typeof SSActiveWearPromoStandardsAuth>;

export interface PromoStandardsInventory {
  productId: string;
  partId: string;
  quantity: number;
  available: boolean;
  warehouse: string;
  lastUpdated: string;
}

export interface PromoStandardsProduct {
  productId: string;
  partId: string;
  name: string;
  description: string;
  brand: string;
  category: string;
  price: number;
  images: string[];
  specifications: Record<string, any>;
}

export interface PromoStandardsOrder {
  orderId: string;
  status: string;
  orderDate: string;
  shipDate?: string;
  trackingNumber?: string;
  items: PromoStandardsOrderItem[];
}

export interface PromoStandardsOrderItem {
  productId: string;
  quantity: number;
  price: number;
  status: string;
}






