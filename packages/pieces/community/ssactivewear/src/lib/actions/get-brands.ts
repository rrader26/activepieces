import { createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getBrandsAction = createAction({
  name: 'get_brands',
  displayName: 'Get Brands',
  description: 'Get all brands from SSActiveWear',
  props: {},
  async run({ auth }) {
    const client = new SSActiveWearClient(auth as any);
    const brands = await client.getBrands();
    return brands;
  },
});






