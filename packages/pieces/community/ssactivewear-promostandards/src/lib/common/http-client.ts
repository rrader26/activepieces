import { HttpMethod } from '@activepieces/pieces-common';
import axios, { AxiosResponse } from 'axios';
import { SSActiveWearPromoStandardsAuth, PromoStandardsInventory, PromoStandardsProduct, PromoStandardsOrder } from './types';

export class SSActiveWearPromoStandardsClient {
  private auth: SSActiveWearPromoStandardsAuth;
  private baseUrl: string;

  constructor(auth: SSActiveWearPromoStandardsAuth) {
    this.auth = auth;
    this.baseUrl = 'https://promostandards.ssactivewear.com';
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
          'Authorization': `Bearer ${this.auth.apiKey}`,
          'X-Account-Number': this.auth.accountNumber,
        },
        data,
        params,
        timeout: 30000,
      });

      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(`SSActiveWear PromoStandards API Error: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
      }
      throw new Error(`SSActiveWear PromoStandards API Error: ${error.message}`);
    }
  }

  // Test the connection
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest(HttpMethod.GET, '/inventory/v2/inventoryservice.svc');
      return true;
    } catch {
      return false;
    }
  }

  // Get inventory for specific products
  async getInventory(productIds: string[]): Promise<PromoStandardsInventory[]> {
    return this.makeRequest<PromoStandardsInventory[]>(HttpMethod.POST, '/inventory/v2/inventoryservice.svc', {
      productIds,
    });
  }

  // Get product data
  async getProductData(productIds: string[]): Promise<PromoStandardsProduct[]> {
    return this.makeRequest<PromoStandardsProduct[]>(HttpMethod.POST, '/productdata/v2/productdataservicev2.svc', {
      productIds,
    });
  }

  // Get order status
  async getOrderStatus(orderIds: string[]): Promise<PromoStandardsOrder[]> {
    return this.makeRequest<PromoStandardsOrder[]>(HttpMethod.POST, '/orderstatus/v2/orderstatusservice.svc', {
      orderIds,
    });
  }
}






