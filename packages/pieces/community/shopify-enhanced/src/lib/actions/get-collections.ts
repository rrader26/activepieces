import { Property, createAction } from '@activepieces/pieces-framework';

export const getCollectionsAction = createAction({
  name: 'get_collections',
  displayName: 'Get Collections',
  description: 'Get all collections.',
  props: {
    limit: Property.Number({
      displayName: 'Limit',
      description: 'The maximum number of collections to return',
      required: false,
      defaultValue: 50,
    }),
    page: Property.Number({
      displayName: 'Page',
      description: 'The page number for pagination',
      required: false,
      defaultValue: 1,
    }),
    title: Property.ShortText({
      displayName: 'Title',
      description: 'Filter collections by title',
      required: false,
    }),
    productId: Property.Number({
      displayName: 'Product ID',
      description: 'Filter collections that contain a specific product',
      required: false,
    }),
    published: Property.Checkbox({
      displayName: 'Published Only',
      description: 'Only return published collections',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const { limit = 50, page = 1, title, productId, published } = propsValue;
    
    let url = `https://${(auth as any).shopName}.myshopify.com/admin/api/2023-10/collections.json?limit=${limit}&page=${page}`;
    
    if (title) {
      url += `&title=${encodeURIComponent(title)}`;
    }
    
    if (productId) {
      url += `&product_id=${productId}`;
    }
    
    if (published !== undefined) {
      url += `&published=${published}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Shopify-Access-Token': (auth as any).adminToken,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get collections: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  },
});
