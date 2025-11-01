import { Property, createAction } from '@activepieces/pieces-framework';
import { SSActiveWearClient } from '../../lib/common';

export const getProductsByWarehousesAction = createAction({
  name: 'get_products_by_warehouses',
  displayName: 'Get Products by Warehouses',
  description: 'Get products filtered by specific warehouses (e.g., "IL,KS")',
  props: {
    sku: Property.ShortText({
      displayName: 'SKU',
      description: 'Product SKU to filter warehouses for',
      required: true,
      defaultValue: 'B00760003',
    }),
    warehouses: Property.ShortText({
      displayName: 'Warehouse Codes',
      description: 'Warehouse abbreviations (e.g., "IL,KS" for Illinois and Kansas)',
      required: true,
      defaultValue: 'IL,KS',
    }),
  },
  async run({ auth, propsValue }) {
    const client = new SSActiveWearClient(auth as any);
    
    try {
      const result = await client.getProductsByWarehouses(propsValue.sku, propsValue.warehouses);
      return result;
    } catch (error) {
      throw new Error(`Unable to fetch products for SKU "${propsValue.sku}" in warehouses "${propsValue.warehouses}". Error: ${error}`);
    }
  },
});






