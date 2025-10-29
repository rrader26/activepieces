import { ShopifyAuth } from './types';
export declare class ShopifyClient {
    private auth;
    constructor(auth: ShopifyAuth);
    testConnection(): Promise<boolean>;
    getShop(): Promise<any>;
    createCustomer(customer: any): Promise<any>;
    getCustomer(id: string): Promise<any>;
    getCustomers(): Promise<any[]>;
    updateCustomer(id: string, customer: any): Promise<any>;
    createProduct(product: any): Promise<any>;
    getProduct(id: string): Promise<any>;
    getProducts(): Promise<any[]>;
    updateProduct(id: string, product: any): Promise<any>;
    createOrder(order: any): Promise<any>;
    getOrder(id: string): Promise<any>;
    getOrders(): Promise<any[]>;
    updateOrder(id: string, order: any): Promise<any>;
    cancelOrder(id: string): Promise<any>;
    closeOrder(id: string): Promise<any>;
    makeRequest(method: 'GET' | 'POST' | 'PUT' | 'DELETE', endpoint: string, data?: any): Promise<any>;
}
