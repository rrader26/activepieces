import { Property, createAction } from '@activepieces/pieces-framework';
import { SanMarClient } from '../../lib/common';

export const searchProductsAction = createAction({
  name: 'search_products',
  displayName: 'Search Products',
  description: 'Search products in SanMar catalog',
  props: {
    query: Property.ShortText({
      displayName: 'Search Query',
      description: 'Search term for products',
      required: true,
    }),
    page: Property.Number({
      displayName: 'Page',
      description: 'Page number for pagination',
      required: false,
      defaultValue: 1,
    }),
    perPage: Property.Number({
      displayName: 'Per Page',
      description: 'Number of products per page (max 100)',
      required: false,
      defaultValue: 50,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SanMarClient(auth as any);
    const result = await client.searchProducts(
      propsValue.query,
      propsValue.page || 1,
      propsValue.perPage || 50
    );
    return result;
  },
});






