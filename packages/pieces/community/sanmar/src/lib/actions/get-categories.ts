import { createAction } from '@activepieces/pieces-framework';
import { SanMarClient } from '../../lib/common';

export const getCategoriesAction = createAction({
  name: 'get_categories',
  displayName: 'Get Categories',
  description: 'Get all product categories from SanMar',
  props: {},
  async run({ auth }) {
    const client = new SanMarClient(auth as any);
    const categories = await client.getCategories();
    return categories;
  },
});






