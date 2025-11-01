import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getStylesWithFieldsAction = createAction({
  name: 'get_styles_with_fields',
  displayName: 'Get Styles with Specific Fields',
  description: 'Get styles with only specific fields to reduce response size',
  props: {
    fields: Property.ShortText({
      displayName: 'Fields',
      description: 'Comma-separated list of fields to return (e.g., "BrandName,Name,Title")',
      required: true,
      defaultValue: 'BrandName,Name,Title',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getStylesWithFields(propsValue.fields);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch styles with fields "${propsValue.fields}". Error: ${error}`);
    }
  },
});






