import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearPromoStandardsClient } from '../../lib/common';

export const getProductDataAction = createAction({
  name: 'get_product_data',
  displayName: 'Get Product Data',
  description: 'Get detailed product information using PromoStandards API',
  props: {
    productIds: Property.Array({
      displayName: 'Product IDs',
      description: 'Array of product IDs to get data for',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearPromoStandardsClient(auth as any);
    
    try {
      const result = await client.getProductData(propsValue.productIds as string[]);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch product data. Error: ${error}`);
    }
  },
});
