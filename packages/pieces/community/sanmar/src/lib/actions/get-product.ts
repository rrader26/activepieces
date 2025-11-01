import { Property, createAction } from '@activepieces/pieces-framework';
import { SanMarClient } from '../../lib/common';

export const getProductAction = createAction({
  name: 'get_product',
  displayName: 'Get Product',
  description: 'Get a specific product by SKU from SanMar',
  props: {
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'Product SKU',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SanMarClient(auth as any);
    const product = await client.getProduct(propsValue.sku);
    return product;
  },
});






