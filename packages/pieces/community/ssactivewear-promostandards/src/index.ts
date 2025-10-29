import {
  HttpMethod,
  createCustomApiCallAction,
} from '@activepieces/pieces-common';
import {
  PieceAuth,
  Property,
  createPiece,
} from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/shared';
import { getInventoryAction } from './lib/actions/get-inventory';
import { getProductDataAction } from './lib/actions/get-product-data';
import { getOrderStatusAction } from './lib/actions/get-order-status';
import { SSActiveWearPromoStandardsAuth } from './lib/common';

// Export custom SSActiveWear PromoStandards client for advanced usage
export { SSActiveWearPromoStandardsClient } from './lib/common';
export * from './lib/common';

const markdown = `
**API Key**:

1. Login to your SSActiveWear account
2. Go to Account Settings -> API Access
3. Generate a new PromoStandards API key
4. Copy the API key

**Account Number**:

Your SSActiveWear account number (this is your username/account identifier).
`;

export const ssActiveWearPromoStandardsAuth = PieceAuth.CustomAuth({
  description: markdown,
  required: true,
  props: {
    apiKey: PieceAuth.SecretText({
      displayName: 'API Key',
      required: true,
    }),
    accountNumber: Property.ShortText({
      displayName: 'Account Number',
      required: true,
    }),
  },
  validate: async ({ auth }) => {
    try {
      const { SSActiveWearPromoStandardsClient } = await import('./lib/common');
      const client = new SSActiveWearPromoStandardsClient(auth as any);
      const isConnected = await client.testConnection();
      if (isConnected) {
        return { valid: true };
      } else {
        return { valid: false, error: 'Invalid credentials or API key' };
      }
    } catch (e) {
      return { valid: false, error: 'Invalid credentials or API key' };
    }
  },
});

const ssActiveWearPromoStandards = createPiece({
  displayName: 'SSActiveWear PromoStandards',
  description: 'SSActiveWear PromoStandards integration for inventory, product data, and order management',
  logoUrl: 'https://cdn.activepieces.com/pieces/ssactivewear.png',
  authors: ["custom"],
  categories: [PieceCategory.COMMERCE],
  minimumSupportedRelease: '0.30.0',
  auth: ssActiveWearPromoStandardsAuth,
  actions: [
    getInventoryAction,
    getProductDataAction,
    getOrderStatusAction,
    createCustomApiCallAction({
      baseUrl: () => 'https://promostandards.ssactivewear.com',
      auth: ssActiveWearPromoStandardsAuth,
      authMapping: async (auth) => {
        const typedAuth = auth as SSActiveWearPromoStandardsAuth;
        return {
          'Authorization': `Bearer ${typedAuth.apiKey}`,
          'X-Account-Number': typedAuth.accountNumber,
        };
      },
    }),
  ],
  triggers: [],
});

export { ssActiveWearPromoStandards };
export default ssActiveWearPromoStandards;
