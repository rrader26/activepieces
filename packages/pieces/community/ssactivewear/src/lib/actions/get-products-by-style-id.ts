import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductsByStyleIdAction = createAction({
  name: 'get_products_by_style_id',
  displayName: 'Get Products by Style ID',
  description: 'Get products by style ID in the SSActiveWear catalog',
  props: {
    styleId: Property.ShortText({
      displayName: 'Style ID',
      description: 'Style ID to search for (e.g., "39")',
      required: true,
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of products to return (optional, for client-side limiting)',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    const result = await client.getProductsByStyleId(propsValue.styleId);
    
    // Apply client-side limiting if specified
    if (propsValue.limit && propsValue.limit > 0) {
      return result.slice(0, propsValue.limit);
    }
    
    return result;
  },
});






