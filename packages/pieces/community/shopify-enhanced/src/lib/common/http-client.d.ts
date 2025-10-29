import { ShopifyAuth } from './types';
export interface HttpRequest {
    url: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    body?: any;
    queryParams?: Record<string, string>;
    auth: ShopifyAuth;
}
export interface HttpResponse<T = any> {
    body: T;
    headers: Record<string, string>;
    status: number;
}
export declare function getBaseUrl(shopName: string): string;
export declare function sendShopifyRequest<T = any>(request: HttpRequest): Promise<HttpResponse<T>>;
