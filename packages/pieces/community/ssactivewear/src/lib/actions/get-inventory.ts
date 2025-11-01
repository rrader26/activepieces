import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getInventoryAction = createAction({
  name: 'get_inventory',
  displayName: 'Get Inventory',
  description: 'Get inventory levels for a specific product',
  props: {
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'Product SKU',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    const inventory = await client.getInventory(propsValue.sku);
    return inventory;
  },
});






