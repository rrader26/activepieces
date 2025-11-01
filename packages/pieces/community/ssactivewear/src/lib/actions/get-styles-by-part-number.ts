import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getStylesByPartNumberAction = createAction({
  name: 'get_styles_by_part_number',
  displayName: 'Get Styles by Part Number',
  description: 'Get styles by part number (supports multiple part numbers, comma-separated)',
  props: {
    partNumbers: Property.ShortText({
      displayName: 'Part Numbers',
      description: 'Part numbers to retrieve (e.g., "00760" or "00760,00761" for multiple)',
      required: true,
      defaultValue: '00760',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getStylesByPartNumber(propsValue.partNumbers);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch styles for part numbers "${propsValue.partNumbers}". Error: ${error}`);
    }
  },
});






