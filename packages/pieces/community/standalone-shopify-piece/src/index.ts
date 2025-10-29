// Standalone Shopify piece for Activepieces
// This is a simplified version that can be loaded into Activepieces environments

import { ShopifyAuth } from './types';
import { getBaseUrl, sendShopifyRequest } from './http-client';

// Re-export all the common functions for external use
export * from './lib/common';
export * from './types';
export * from './http-client';

// Main Shopify client class for easy usage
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
        method: 'GET',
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
      method: 'GET',
      url: '/shop.json',
    });
    return response.body;
  }

  // Customer operations
  async createCustomer(customer: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'POST',
      url: '/customers.json',
      body: { customer },
    });
    return response.body.customer;
  }

  async getCustomer(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: `/customers/${id}.json`,
    });
    return response.body.customer;
  }

  async getCustomers(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: '/customers.json',
    });
    return response.body.customers;
  }

  async updateCustomer(id: string, customer: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'PUT',
      url: `/customers/${id}.json`,
      body: { customer },
    });
    return response.body.customer;
  }

  // Product operations
  async createProduct(product: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'POST',
      url: '/products.json',
      body: { product },
    });
    return response.body.product;
  }

  async getProduct(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: `/products/${id}.json`,
    });
    return response.body.product;
  }

  async getProducts(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: '/products.json',
    });
    return response.body.products;
  }

  async updateProduct(id: string, product: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'PUT',
      url: `/products/${id}.json`,
      body: { product },
    });
    return response.body.product;
  }

  // Order operations
  async createOrder(order: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'POST',
      url: '/orders.json',
      body: { order },
    });
    return response.body.order;
  }

  async getOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: `/orders/${id}.json`,
    });
    return response.body.order;
  }

  async getOrders(): Promise<any[]> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'GET',
      url: '/orders.json',
    });
    return response.body.orders;
  }

  async updateOrder(id: string, order: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'PUT',
      url: `/orders/${id}.json`,
      body: { order },
    });
    return response.body.order;
  }

  async cancelOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'POST',
      url: `/orders/${id}/cancel.json`,
    });
    return response.body.order;
  }

  async closeOrder(id: string): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method: 'POST',
      url: `/orders/${id}/close.json`,
    });
    return response.body.order;
  }

  // Custom API call method
  async makeRequest(method: 'GET' | 'POST' | 'PUT' | 'DELETE', endpoint: string, data?: any): Promise<any> {
    const response = await sendShopifyRequest({
      auth: this.auth,
      method,
      url: endpoint,
      body: data,
    });
    return response.body;
  }
}

// Default export for easy importing
export default ShopifyClient;