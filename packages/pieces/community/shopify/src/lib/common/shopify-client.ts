import { HttpMethod } from '@activepieces/pieces-common';
import { ShopifyAuth } from './types';
import { getBaseUrl, sendShopifyRequest } from './index';

// Enhanced Shopify client class for advanced usage
export class ShopifyClient {
  private auth: ShopifyAuth;

  constructor(auth: ShopifyAuth) {
    this.auth = auth;
  }

  // Test the connection
  async testConnection(): Promise<boolean> {
    try {
      await sendShopifyRequest({
        auth: this.auth,
        method: HttpMethod.GET,
        url: '/shop.json',
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get shop information
  async getShop(): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: '/shop.json',
    });
    return response.body;
  }

  // Customer operations
  async createCustomer(customer: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.POST,
      url: '/customers.json',
      body: { customer },
    });
    return response.body.customer;
  }

  async getCustomer(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: `/customers/${id}.json`,
    });
    return response.body.customer;
  }

  async getCustomers(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: '/customers.json',
    });
    return response.body.customers;
  }

  async updateCustomer(id: string, customer: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.PUT,
      url: `/customers/${id}.json`,
      body: { customer },
    });
    return response.body.customer;
  }

  // Product operations
  async createProduct(product: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.POST,
      url: '/products.json',
      body: { product },
    });
    return response.body.product;
  }

  async getProduct(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: `/products/${id}.json`,
    });
    return response.body.product;
  }

  async getProducts(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: '/products.json',
    });
    return response.body.products;
  }

  async updateProduct(id: string, product: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.PUT,
      url: `/products/${id}.json`,
      body: { product },
    });
    return response.body.product;
  }

  // Order operations
  async createOrder(order: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.POST,
      url: '/orders.json',
      body: { order },
    });
    return response.body.order;
  }

  async getOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: `/orders/${id}.json`,
    });
    return response.body.order;
  }

  async getOrders(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.GET,
      url: '/orders.json',
    });
    return response.body.orders;
  }

  async updateOrder(id: string, order: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.PUT,
      url: `/orders/${id}.json`,
      body: { order },
    });
    return response.body.order;
  }

  async cancelOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.POST,
      url: `/orders/${id}/cancel.json`,
    });
    return response.body.order;
  }

  async closeOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: HttpMethod.POST,
      url: `/orders/${id}/close.json`,
    });
    return response.body.order;
  }

  // Custom API call method
  async makeRequest(method: HttpMethod, endpoint: string, data?: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method,
      url: endpoint,
      body: data,
    });
    return response.body;
  }
}
