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
import { getBrandsAction } from './lib/actions/get-brands';
import { getCategoriesAction } from './lib/actions/get-categories';
import { getInventoryAction } from './lib/actions/get-inventory';
import { getProductAction } from './lib/actions/get-product';
import { getProductsAction } from './lib/actions/get-products';
import { searchProductsAction } from './lib/actions/search-products';
import { SanMarAuth } from './lib/common';

// Export custom SanMar client for advanced usage
export { SanMarClient } from './lib/common';
export * from './lib/common';

const markdown = `
**SanMar Customer Number**:

Your SanMar customer number (integer value).

**SanMar Username & Password**:

Use your SanMar.com account credentials for authentication.
`;

export const sanMarAuth = PieceAuth.CustomAuth({
  description: markdown,
  required: true,
  props: {
    customerNumber: Property.Number({
      displayName: 'SanMar Customer Number',
      required: true,
    }),
    username: Property.ShortText({
      displayName: 'SanMar Username',
      required: true,
    }),
    password: PieceAuth.SecretText({
      displayName: 'SanMar Password',
      required: true,
    }),
  },
  validate: async ({ auth }) => {
    try {
      const { SanMarClient } = await import('./lib/common');
      const client = new SanMarClient(auth as any);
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

const sanMar = createPiece({
  displayName: 'SanMar',
  description: 'SanMar supplier integration for product and inventory management',
  logoUrl: 'https://cdn.activepieces.com/pieces/sanmar.png',
  authors: ["custom"],
  categories: [PieceCategory.COMMERCE],
  minimumSupportedRelease: '0.30.0',
  auth: sanMarAuth,
  actions: [
    getProductsAction,
    getProductAction,
    searchProductsAction,
    getCategoriesAction,
    getBrandsAction,
    getInventoryAction,
    createCustomApiCallAction({
      baseUrl: () => 'https://api.sanmar.com/v1',
      auth: sanMarAuth,
      authMapping: async (auth) => {
        const typedAuth = auth as SanMarAuth;
        return {
          'SanMarCustomerNumber': typedAuth.customerNumber.toString(),
          'SanMarUserName': typedAuth.username,
          'SanMarUserPassword': typedAuth.password,
        };
      },
    }),
  ],
  triggers: [],
});

export { sanMar };
export default sanMar;
