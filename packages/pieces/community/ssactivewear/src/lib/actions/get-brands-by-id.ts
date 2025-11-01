import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getBrandsByIdAction = createAction({
  name: 'get_brands_by_id',
  displayName: 'Get Brands by ID',
  description: 'Get specific brands by brand ID (supports multiple brand IDs, comma-separated)',
  props: {
    brandIds: Property.ShortText({
      displayName: 'Brand IDs',
      description: 'Brand IDs to retrieve (e.g., "31" or "31,32,33" for multiple)',
      required: true,
      defaultValue: '31',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getBrandsById(propsValue.brandIds);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch brands for IDs "${propsValue.brandIds}". Error: ${error}`);
    }
  },
});






