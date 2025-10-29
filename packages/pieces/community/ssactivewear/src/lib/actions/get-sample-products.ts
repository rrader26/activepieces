import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getSampleProductsAction = createAction({
  name: 'get_sample_products',
  displayName: 'Get Sample Products (Recommended)',
  description: 'Get a small sample of products using specific filters to avoid API timeouts',
  props: {
    styleName: Property.ShortText({
      displayName: 'Style Name',
      description: 'Style name to filter by (e.g., "Gildan 5000", "Bella Canvas 3001CVC")',
      required: false,
      defaultValue: 'Gildan',
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of products to return (recommended: 10-50)',
      required: false,
      defaultValue: 25,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getProductsByStyle(propsValue.styleName || 'Gildan');
      
      // Apply client-side limiting
      const limit = Math.min(propsValue.limit || 25, 100);
      return result.slice(0, limit);
    } catch (error) {
      throw new Error(`Unable to fetch products for style "${propsValue.styleName}". Try a different style name or use 'Get Product' for a specific SKU. Error: ${error}`);
    }
  },
});
