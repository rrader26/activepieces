import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getStylesByStyleIdAction = createAction({
  name: 'get_styles_by_style_id',
  displayName: 'Get Styles by Style ID',
  description: 'Get styles by style ID (supports multiple style IDs, comma-separated)',
  props: {
    styleIds: Property.ShortText({
      displayName: 'Style IDs',
      description: 'Style IDs to retrieve (e.g., "39" or "39,40,41" for multiple)',
      required: true,
      defaultValue: '39',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getStylesByStyleId(propsValue.styleIds);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch styles for style IDs "${propsValue.styleIds}". Error: ${error}`);
    }
  },
});






