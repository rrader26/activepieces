import axios, { AxiosResponse } from 'axios';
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

export function getBaseUrl(shopName: string): string {
  return `https://${shopName}.myshopify.com/admin/api/2023-10`;
}

export async function sendShopifyRequest<T = any>(request: HttpRequest): Promise<HttpResponse<T>> {
  const { url, method, body, queryParams, auth } = request;
  const baseUrl = getBaseUrl(auth.shopName);
  const fullUrl = `${baseUrl}${url}`;

  try {
    const response: AxiosResponse<T> = await axios({
      method,
      url: fullUrl,
      data: body,
      params: queryParams,
      headers: {
        'X-Shopify-Access-Token': auth.adminToken,
        'Content-Type': 'application/json',
      },
    });

    return {
      body: response.data,
      headers: response.headers as Record<string, string>,
      status: response.status,
    };
  } catch (error: any) {
    if (error.response) {
      throw new Error(`Shopify API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    }
    throw new Error(`Network Error: ${error.message}`);
  }
}
