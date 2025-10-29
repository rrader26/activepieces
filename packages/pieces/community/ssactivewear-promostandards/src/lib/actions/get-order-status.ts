import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearPromoStandardsClient } from '../../lib/common';

export const getOrderStatusAction = createAction({
  name: 'get_order_status',
  displayName: 'Get Order Status',
  description: 'Get order status and tracking information using PromoStandards API',
  props: {
    orderIds: Property.Array({
      displayName: 'Order IDs',
      description: 'Array of order IDs to get status for',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearPromoStandardsClient(auth as any);
    
    try {
      const result = await client.getOrderStatus(propsValue.orderIds as string[]);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch order status. Error: ${error}`);
    }
  },
});
