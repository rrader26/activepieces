import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearPromoStandardsClient } from '../../lib/common';

export const getInventoryAction = createAction({
  name: 'get_inventory',
  displayName: 'Get Inventory',
  description: 'Get inventory levels for specific products using PromoStandards API',
  props: {
    productIds: Property.Array({
      displayName: 'Product IDs',
      description: 'Array of product IDs to get inventory for',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearPromoStandardsClient(auth as any);
    
    try {
      const result = await client.getInventory(propsValue.productIds as string[]);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch inventory for products. Error: ${error}`);
    }
  },
});
