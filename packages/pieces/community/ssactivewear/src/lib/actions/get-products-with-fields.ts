import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductsWithFieldsAction = createAction({
  name: 'get_products_with_fields',
  displayName: 'Get Products with Specific Fields',
  description: 'Get products with only specific fields to reduce response size',
  props: {
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'Product SKU to get fields for',
      required: true,
      defaultValue: 'B00760003',
    }),
    fields: Property.ShortText({
      displayName: 'Fields',
      description: 'Comma-separated list of fields to return (e.g., "Sku,Gtin,Qty,CustomerPrice")',
      required: true,
      defaultValue: 'Sku,Gtin,Qty,CustomerPrice',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getProductsWithFields(propsValue.sku, propsValue.fields);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch products for SKU "${propsValue.sku}" with fields "${propsValue.fields}". Error: ${error}`);
    }
  },
});






