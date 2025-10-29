import { Property, createAction } from '@activepieces/pieces-framework';

export const addProductToCollectionAction = createAction({
  name: 'add_product_to_collection',
  displayName: 'Add Product to Collection',
  description: 'Add a product to a collection.',
  props: {
    collectionId: Property.Number({
      displayName: 'Collection ID',
      description: 'The ID of the collection',
      required: true,
    }),
    productId: Property.Number({
      displayName: 'Product ID',
      description: 'The ID of the product to add',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    const { collectionId, productId } = propsValue;
    
    const response = await fetch(`https://${(auth as any).shopName}.myshopify.com/admin/api/2023-10/collections/${collectionId}/products.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': (auth as any).adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product_id: productId,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to add product to collection: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  },
});
