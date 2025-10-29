import { Property, createAction } from '@activepieces/pieces-framework';

export const updateProductVariantAction = createAction({
  name: 'update_product_variant',
  displayName: 'Update Product Variant',
  description: 'Update an existing product variant.',
  props: {
    variantId: Property.Number({
      displayName: 'Variant ID',
      description: 'The ID of the variant to update',
      required: true,
    }),
    title: Property.ShortText({
      displayName: 'Title',
      description: 'The title of the variant',
      required: false,
    }),
    price: Property.Number({
      displayName: 'Price',
      description: 'The price of the variant',
      required: false,
    }),
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'The SKU of the variant',
      required: false,
    }),
    inventoryQuantity: Property.Number({
      displayName: 'Inventory Quantity',
      description: 'The inventory quantity of the variant',
      required: false,
    }),
    weight: Property.Number({
      displayName: 'Weight',
      description: 'The weight of the variant',
      required: false,
    }),
    weightUnit: Property.StaticDropdown({
      displayName: 'Weight Unit',
      description: 'The unit of weight',
      required: false,
      options: {
        options: [
          { label: 'Grams', value: 'g' },
          { label: 'Kilograms', value: 'kg' },
          { label: 'Ounces', value: 'oz' },
          { label: 'Pounds', value: 'lb' },
        ],
      },
    }),
  },
  async run({ auth, propsValue }) {
    const { variantId, ...variantData } = propsValue;
    
    const response = await fetch(`https://${(auth as any).shopName}.myshopify.com/admin/api/2023-10/variants/${variantId}.json`, {
      method: 'PUT',
      headers: {
        'X-Shopify-Access-Token': (auth as any).adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        variant: variantData,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update variant: ${response.statusText}`);
    }

    const data = await response.json();
    return data.variant;
  },
});
