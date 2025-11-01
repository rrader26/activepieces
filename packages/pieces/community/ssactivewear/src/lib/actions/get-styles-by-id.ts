import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getStylesByIdAction = createAction({
  name: 'get_styles_by_id',
  displayName: 'Get Styles by Identifier',
  description: 'Get specific styles by style identifier (supports multiple identifiers, comma-separated)',
  props: {
    identifiers: Property.ShortText({
      displayName: 'Style Identifiers',
      description: 'Style identifiers (StyleID, PartNumber, or BrandName Name) (e.g., "Gildan 5000" or "39,Gildan 5000")',
      required: true,
      defaultValue: 'Gildan 5000',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getStylesById(propsValue.identifiers);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch styles for identifiers "${propsValue.identifiers}". Error: ${error}`);
    }
  },
});






