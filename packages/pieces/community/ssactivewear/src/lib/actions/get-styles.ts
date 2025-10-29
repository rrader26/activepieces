import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getStylesAction = createAction({
  name: 'get_styles',
  displayName: 'Get Styles (Filtered)',
  description: 'Get styles using search filtering to avoid large datasets',
  props: {
    searchTerm: Property.ShortText({
      displayName: 'Search Term',
      description: 'Search term to filter styles (e.g., "Gildan", "2000", "Gildan 2000")',
      required: true,
      defaultValue: 'Gildan',
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of styles to return (recommended: 2-50)',
      required: false,
      defaultValue: 10,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      // Use search filtering to get a smaller dataset
      const result = await client.searchStyles(propsValue.searchTerm);
      
      // Apply client-side limiting
      const limit = Math.min(propsValue.limit || 10, 100);
      return result.slice(0, limit);
    } catch (error) {
      throw new Error(`Unable to fetch styles for search term "${propsValue.searchTerm}". Try a different search term. Error: ${error}`);
    }
  },
});
