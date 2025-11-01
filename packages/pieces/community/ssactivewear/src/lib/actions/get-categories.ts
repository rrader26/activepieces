import { createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getCategoriesAction = createAction({
  name: 'get_categories',
  displayName: 'Get Categories',
  description: 'Get all product categories from SSActiveWear',
  props: {},
  async run({ auth }) {
    const client = new SSActiveWearClient(auth as any);
    const categories = await client.getCategories();
    return categories;
  },
});






