import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getCategoriesByIdAction = createAction({
  name: 'get_categories_by_id',
  displayName: 'Get Categories by ID',
  description: 'Get specific categories by category ID (supports multiple IDs, comma-separated)',
  props: {
    categoryIds: Property.ShortText({
      displayName: 'Category IDs',
      description: 'Category IDs to retrieve (e.g., "81" or "81,82,83" for multiple)',
      required: true,
      defaultValue: '81',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getCategoriesById(propsValue.categoryIds);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch categories for IDs "${propsValue.categoryIds}". Error: ${error}`);
    }
  },
});






