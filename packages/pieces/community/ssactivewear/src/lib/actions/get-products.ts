import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductsAction = createAction({
  name: 'get_products',
  displayName: 'Get Products by Style',
  description: 'Get products filtered by style name (supports multiple styles, comma-separated)',
  props: {
    styles: Property.ShortText({
      displayName: 'Style Names',
      description: 'Style names to filter by (e.g., "Gildan 5000" or "00760,Gildan 5000" for multiple)',
      required: true,
      defaultValue: 'Gildan 5000',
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
      const result = await client.getProductsByStyle(propsValue.styles);
      
      // Apply client-side limiting if specified
      if (propsValue.limit && propsValue.limit > 0) {
        return result.slice(0, propsValue.limit);
      }
      
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch products for styles "${propsValue.styles}". Error: ${error}`);
    }
  },
});
