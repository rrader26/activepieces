import { api } from '@/lib/api';

export interface CheckoutCartRequest {
  items: {
    templateId: string;
    projectId: string;
  }[];
}

export interface CheckoutCartResponse {
  purchaseIds: string[];
  flowIds: string[];
  checkoutUrl: string | null; // Stripe checkout URL if any SELL items
  status: 'COMPLETED' | 'PENDING_PAYMENT';
  freeProcessed: number;
  rentProcessed: number;
  sellProcessed: number;
}

export const templateCartApi = {
  checkout: async (request: CheckoutCartRequest): Promise<CheckoutCartResponse> => {
    return api.post<CheckoutCartResponse>('/v1/custom-flow-templates/cart/checkout', request);
  },
};

