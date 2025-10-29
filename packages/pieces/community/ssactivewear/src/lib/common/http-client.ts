import { HttpMethod } from '@activepieces/pieces-common';
import axios, { AxiosResponse } from 'axios';
import { SSActiveWearAuth, SSActiveWearProduct, SSActiveWearCategory, SSActiveWearStyle, SSActiveWearBrand, SSActiveWearInventory } from './types';

interface ProductFilters {
  category?: string;
  brand?: string;
  availability?: string;
  search?: string;
}

export class SSActiveWearClient {
  private auth: SSActiveWearAuth;
  private baseUrl: string;

  constructor(auth: SSActiveWearAuth) {
    this.auth = auth;
    this.baseUrl = 'https://api.ssactivewear.com/V2';
  }

  private async makeRequest<T>(
    method: HttpMethod,
    endpoint: string,
    data?: any,
    params?: Record<string, any>
  ): Promise<T> {
    try {
      const response: AxiosResponse<T> = await axios({
        method,
        url: `${this.baseUrl}${endpoint}`,
        headers: {
          'Content-Type': 'application/json',
        },
        auth: {
          username: this.auth.accountNumber,
          password: this.auth.apiKey,
        },
        data,
        params,
        maxContentLength: 50 * 1024 * 1024, // 50MB limit
        maxBodyLength: 50 * 1024 * 1024, // 50MB limit
        timeout: 30000, // 30 second timeout
      });

      return response.data;
    } catch (error: any) {
      if (error.code === 'ECONNABORTED') {
        throw new Error('SSActiveWear API Error: Request timeout - response too large. Try using smaller page sizes.');
      }
      if (error.response) {
        throw new Error(`SSActiveWear API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`SSActiveWear API Error: ${error.message}`);
    }
  }

  // Test the connection
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest(HttpMethod.GET, '/Categories');
      return true;
    } catch {
      return false;
    }
  }

  // Get all products (WARNING: This returns ALL products - use with caution)
  async getProducts(): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, '/products/');
  }

  // Get a specific product by SKU
  async getProduct(sku: string): Promise<SSActiveWearProduct> {
    return this.makeRequest<SSActiveWearProduct>(HttpMethod.GET, `/products/${sku}`);
  }

  // Get all categories
  async getCategories(): Promise<SSActiveWearCategory[]> {
    return this.makeRequest<SSActiveWearCategory[]>(HttpMethod.GET, '/categories/');
  }

  // Get specific categories by ID
  async getCategoriesById(categoryIds: string): Promise<SSActiveWearCategory[]> {
    return this.makeRequest<SSActiveWearCategory[]>(HttpMethod.GET, `/categories/${categoryIds}`);
  }

  // Get categories with specific fields
  async getCategoriesWithFields(fields: string): Promise<SSActiveWearCategory[]> {
    return this.makeRequest<SSActiveWearCategory[]>(HttpMethod.GET, '/categories/', undefined, {
      fields: fields,
    });
  }

  // Get all styles
  async getStyles(): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, '/styles/');
  }

  // Get specific styles by identifier
  async getStylesById(identifiers: string): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, `/styles/${identifiers}`);
  }

  // Search styles
  async searchStyles(searchTerm: string): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, '/styles/', undefined, {
      search: searchTerm,
    });
  }

  // Get styles by style ID
  async getStylesByStyleId(styleIds: string): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, '/styles/', undefined, {
      styleid: styleIds,
    });
  }

  // Get styles by part number
  async getStylesByPartNumber(partNumbers: string): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, '/styles/', undefined, {
      partnumber: partNumbers,
    });
  }

  // Get styles with specific fields
  async getStylesWithFields(fields: string): Promise<SSActiveWearStyle[]> {
    return this.makeRequest<SSActiveWearStyle[]>(HttpMethod.GET, '/styles/', undefined, {
      fields: fields,
    });
  }

  // Get all brands
  async getBrands(): Promise<SSActiveWearBrand[]> {
    return this.makeRequest<SSActiveWearBrand[]>(HttpMethod.GET, '/Brands/');
  }

  // Get specific brands by ID
  async getBrandsById(brandIds: string): Promise<SSActiveWearBrand[]> {
    return this.makeRequest<SSActiveWearBrand[]>(HttpMethod.GET, `/Brands/${brandIds}`);
  }

  // Filter products by style (supports multiple styles, comma-separated)
  async getProductsByStyle(styles: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, '/products/', undefined, {
      style: styles,
    });
  }

  // Filter products by style ID (supports multiple style IDs, comma-separated)
  async getProductsByStyleId(styleIds: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, '/products/', undefined, {
      styleid: styleIds,
    });
  }

  // Filter products by part number (supports multiple part numbers, comma-separated)
  async getProductsByPartNumber(partNumbers: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, '/products/', undefined, {
      partnumber: partNumbers,
    });
  }

  // Get specific products by SKU/GTIN/YourSku (supports multiple identifiers, comma-separated)
  async getProductsByIdentifiers(identifiers: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, `/products/${identifiers}`);
  }

  // Filter products by warehouses
  async getProductsByWarehouses(sku: string, warehouses: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, `/products/${sku}`, undefined, {
      Warehouses: warehouses,
    });
  }

  // Filter specific fields in response
  async getProductsWithFields(sku: string, fields: string): Promise<SSActiveWearProduct[]> {
    return this.makeRequest<SSActiveWearProduct[]>(HttpMethod.GET, `/products/${sku}`, undefined, {
      fields: fields,
    });
  }

  // Get inventory levels for a product
  async getInventory(sku: string): Promise<SSActiveWearInventory> {
    return this.makeRequest<SSActiveWearInventory>(HttpMethod.GET, `/inventory/${sku}`);
  }
}
