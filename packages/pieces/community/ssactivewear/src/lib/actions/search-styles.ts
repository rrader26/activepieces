import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const searchStylesAction = createAction({
  name: 'search_styles',
  displayName: 'Search Styles',
  description: 'Search styles by search term',
  props: {
    searchTerm: Property.ShortText({
      displayName: 'Search Term',
      description: 'Search term to find styles (e.g., "Gildan", "2000", "Gildan 2000")',
      required: true,
      defaultValue: 'Gildan',
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of styles to return (optional)',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.searchStyles(propsValue.searchTerm);
      
      // Apply client-side limiting if specified
      if (propsValue.limit && propsValue.limit > 0) {
        return result.slice(0, propsValue.limit);
      }
      
      return result;
    } catch (error) {
      throw new Error(`Unable to search styles for term "${propsValue.searchTerm}". Error: ${error}`);
    }
  },
});






