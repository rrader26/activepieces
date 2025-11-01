import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getCategoriesWithFieldsAction = createAction({
  name: 'get_categories_with_fields',
  displayName: 'Get Categories with Specific Fields',
  description: 'Get categories with only specific fields to reduce response size',
  props: {
    fields: Property.ShortText({
      displayName: 'Fields',
      description: 'Comma-separated list of fields to return (e.g., "CategoryID,Name")',
      required: true,
      defaultValue: 'CategoryID,Name',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getCategoriesWithFields(propsValue.fields);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch categories with fields "${propsValue.fields}". Error: ${error}`);
    }
  },
});






