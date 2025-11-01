import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductsByPartNumberAction = createAction({
  name: 'get_products_by_part_number',
  displayName: 'Get Products by Part Number',
  description: 'Get products by part number in the SSActiveWear catalog',
  props: {
    partNumber: Property.ShortText({
      displayName: 'Part Number',
      description: 'Part number to search for (e.g., "00760")',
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
    const result = await client.getProductsByPartNumber(propsValue.partNumber);
    
    // Apply client-side limiting if specified
    if (propsValue.limit && propsValue.limit > 0) {
      return result.slice(0, propsValue.limit);
    }
    
    return result;
  },
});






