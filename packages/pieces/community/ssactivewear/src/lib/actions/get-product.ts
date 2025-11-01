import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductAction = createAction({
  name: 'get_product',
  displayName: 'Get Product',
  description: 'Get a specific product by SKU from SSActiveWear',
  props: {
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'Product SKU',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    const product = await client.getProduct(propsValue.sku);
    return product;
  },
});






