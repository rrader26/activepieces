import { Property, createAction } from '@activepieces/pieces-framework';

export const createCollectionAction = createAction({
  name: 'create_collection',
  displayName: 'Create Collection',
  description: 'Create a new product collection.',
  props: {
    title: Property.ShortText({
      displayName: 'Title',
      description: 'The title of the collection',
      required: true,
    }),
    bodyHtml: Property.LongText({
      displayName: 'Body HTML',
      description: 'The description of the collection',
      required: false,
    }),
    handle: Property.ShortText({
      displayName: 'Handle',
      description: 'The handle of the collection (URL-friendly version of title)',
      required: false,
    }),
    published: Property.Checkbox({
      displayName: 'Published',
      description: 'Whether the collection is published',
      required: false,
      defaultValue: true,
    }),
    sortOrder: Property.StaticDropdown({
      displayName: 'Sort Order',
      description: 'The sort order of the collection',
      required: false,
      options: {
        options: [
          { label: 'Manual', value: 'manual' },
          { label: 'Best Selling', value: 'best-selling' },
          { label: 'Title A-Z', value: 'title-ascending' },
          { label: 'Title Z-A', value: 'title-descending' },
          { label: 'Price Low to High', value: 'price-ascending' },
          { label: 'Price High to Low', value: 'price-descending' },
          { label: 'Created Date', value: 'created' },
        ],
      },
    }),
    templateSuffix: Property.ShortText({
      displayName: 'Template Suffix',
      description: 'The template suffix for the collection',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const response = await fetch(`https://${(auth as any).shopName}.myshopify.com/admin/api/2023-10/collections.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': (auth as any).adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        collection: propsValue,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to create collection: ${response.statusText}`);
    }

    const data = await response.json();
    return data.collection;
  },
});
