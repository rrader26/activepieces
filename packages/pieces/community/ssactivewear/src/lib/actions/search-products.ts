import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const searchProductsAction = createAction({
  name: 'search_products',
  displayName: 'Get Products by Identifiers',
  description: 'Get specific products by SKU, GTIN, or YourSku (supports multiple identifiers, comma-separated)',
  props: {
    identifiers: Property.ShortText({
      displayName: 'Product Identifiers',
      description: 'SKU, GTIN, or YourSku identifiers (e.g., "B00760004" or "81480,B00760004" for multiple)',
      required: true,
      defaultValue: 'B00760004',
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of products to return (optional)',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getProductsByIdentifiers(propsValue.identifiers);
      
      // Apply client-side limiting if specified
      if (propsValue.limit && propsValue.limit > 0) {
        return result.slice(0, propsValue.limit);
      }
      
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch products for identifiers "${propsValue.identifiers}". Error: ${error}`);
    }
  },
});
