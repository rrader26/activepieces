import { createAction } from '@activepieces/pieces-framework';
import { SanMarClient } from '../../lib/common';

export const getBrandsAction = createAction({
  name: 'get_brands',
  displayName: 'Get Brands',
  description: 'Get all brands from SanMar',
  props: {},
  async run({ auth }) {
    const client = new SanMarClient(auth as any);
    const brands = await client.getBrands();
    return brands;
  },
});






