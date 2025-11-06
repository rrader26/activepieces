import { api } from '@/lib/api';

export interface CustomApiKey {
  id: string;
  name: string;
  description?: string;
  keyPrefix: string;
  created: string;
  lastUsedAt?: string;
  isActive: boolean;
  expiresAt?: string;
  permissions: string[];
}

export interface CustomApiKeyWithSecret extends CustomApiKey {
  secret: string;
}

export interface CreateCustomApiKeyRequest {
  name: string;
  description?: string;
  permissions?: string[];
  expiresAt?: string;
}

export interface CustomApiKeyListResponse {
  data: CustomApiKey[];
  next: null;
  previous: null;
}

export const customApiKeyApi = {
  list(): Promise<CustomApiKeyListResponse> {
    return api.get<CustomApiKeyListResponse>('/v1/api-keys');
  },
  create(request: CreateCustomApiKeyRequest): Promise<CustomApiKeyWithSecret> {
    return api.post<CustomApiKeyWithSecret>('/v1/api-keys', request);
  },
  delete(id: string): Promise<{ success: boolean }> {
    return api.delete<{ success: boolean }>(`/v1/api-keys/${id}`);
  },
  toggleStatus(id: string): Promise<{ success: boolean }> {
    return api.patch<{ success: boolean }>(`/v1/api-keys/${id}/toggle`);
  },
};

