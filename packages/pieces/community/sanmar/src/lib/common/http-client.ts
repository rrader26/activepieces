import { HttpMethod } from '@activepieces/pieces-common';
import axios, { AxiosResponse } from 'axios';
import { SanMarAuth, SanMarProductListResponse, SanMarProduct, SanMarCategory, SanMarBrand } from './types';

interface ProductFilters {
  category?: string;
  brand?: string;
  availability?: string;
  search?: string;
}

export class SanMarClient {
  private auth: SanMarAuth;
  private baseUrl: string;

  constructor(auth: SanMarAuth) {
    this.auth = auth;
    this.baseUrl = 'https://api.sanmar.com/v1';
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
        data: {
          ...data,
          SanMarCustomerNumber: this.auth.customerNumber,
          SanMarUserName: this.auth.username,
          SanMarUserPassword: this.auth.password,
        },
        params,
      });

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`SanMar API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`SanMar API Error: ${error.message}`);
    }
  }

  // Test the connection
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest(HttpMethod.GET, '/health');
      return true;
    } catch {
      return false;
    }
  }

  // Get all products with pagination
  async getProducts(page: number = 1, perPage: number = 50): Promise<SanMarProductListResponse> {
    const params: Record<string, any> = {
      page,
      per_page: perPage,
    };

    return this.makeRequest<SanMarProductListResponse>(HttpMethod.GET, '/products', undefined, params);
  }

  // Get a specific product by SKU
  async getProduct(sku: string): Promise<SanMarProduct> {
    return this.makeRequest<SanMarProduct>(HttpMethod.GET, `/products/${sku}`);
  }

  // Get all categories
  async getCategories(): Promise<SanMarCategory[]> {
    return this.makeRequest<SanMarCategory[]>(HttpMethod.GET, '/categories');
  }

  // Get all brands
  async getBrands(): Promise<SanMarBrand[]> {
    return this.makeRequest<SanMarBrand[]>(HttpMethod.GET, '/brands');
  }

  // Search products
  async searchProducts(query: string, page: number = 1, perPage: number = 50): Promise<SanMarProductListResponse> {
    return this.makeRequest<SanMarProductListResponse>(HttpMethod.GET, '/products/search', undefined, {
      q: query,
      page,
      per_page: perPage,
    });
  }

  // Get products by category
  async getProductsByCategory(categoryId: string, page: number = 1, perPage: number = 50): Promise<SanMarProductListResponse> {
    return this.makeRequest<SanMarProductListResponse>(HttpMethod.GET, `/categories/${categoryId}/products`, undefined, {
      page,
      per_page: perPage,
    });
  }

  // Get products by brand
  async getProductsByBrand(brandId: string, page: number = 1, perPage: number = 50): Promise<SanMarProductListResponse> {
    return this.makeRequest<SanMarProductListResponse>(HttpMethod.GET, `/brands/${brandId}/products`, undefined, {
      page,
      per_page: perPage,
    });
  }

  // Get inventory levels for a product
  async getInventory(sku: string): Promise<{ sku: string; quantity: number; availability: string }> {
    return this.makeRequest<{ sku: string; quantity: number; availability: string }>(HttpMethod.GET, `/products/${sku}/inventory`);
  }

  // Get bulk inventory levels
  async getBulkInventory(skus: string[]): Promise<{ sku: string; quantity: number; availability: string }[]> {
    return this.makeRequest<{ sku: string; quantity: number; availability: string }[]>(HttpMethod.POST, '/inventory/bulk', { skus });
  }
}
