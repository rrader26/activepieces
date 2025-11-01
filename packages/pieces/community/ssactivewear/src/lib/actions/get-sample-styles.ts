import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getSampleStylesAction = createAction({
  name: 'get_sample_styles',
  displayName: 'Get Sample Styles (Recommended)',
  description: 'Get a small sample of styles using specific filters to avoid API timeouts',
  props: {
    searchTerm: Property.ShortText({
      displayName: 'Search Term',
      description: 'Search term to filter styles (e.g., "Gildan", "Bella Canvas", "2000")',
      required: false,
      defaultValue: 'Gildan',
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of styles to return (recommended: 2-10)',
      required: false,
      defaultValue: 5,
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.searchStyles(propsValue.searchTerm || 'Gildan');
      
      // Apply client-side limiting
      const limit = Math.min(propsValue.limit || 5, 50);
      return result.slice(0, limit);
    } catch (error) {
      throw new Error(`Unable to fetch styles for search term "${propsValue.searchTerm}". Try a different search term. Error: ${error}`);
    }
  },
});






