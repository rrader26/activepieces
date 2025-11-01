import { api } from '@/lib/api';
import {
  AppConnectionWithoutSensitiveData,
  ListGlobalConnectionsRequestQuery,
  SeekPage,
  UpdateGlobalConnectionValueRequestBody,
  UpsertGlobalConnectionRequestBody,
} from '@activepieces/shared';

export const globalConnectionsApi = {
  list(
    request: ListGlobalConnectionsRequestQuery,
  ): Promise<SeekPage<AppConnectionWithoutSensitiveData>> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.get<SeekPage<AppConnectionWithoutSensitiveData>>(
      '/v1/custom-global-connections',
      request,
    ).catch((error: any) => {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        return api.get<SeekPage<AppConnectionWithoutSensitiveData>>(
          '/v1/global-connections',
          request,
        );
      }
      throw error;
    });
  },
  upsert(
    request: UpsertGlobalConnectionRequestBody,
  ): Promise<AppConnectionWithoutSensitiveData> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<AppConnectionWithoutSensitiveData>(
      '/v1/custom-global-connections',
      request,
    ).catch((error: any) => {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        return api.post<AppConnectionWithoutSensitiveData>(
          '/v1/global-connections',
          request,
        );
      }
      throw error;
    });
  },
  delete(id: string): Promise<void> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.delete<void>(`/v1/custom-global-connections/${id}`).catch((error: any) => {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        return api.delete<void>(`/v1/global-connections/${id}`);
      }
      throw error;
    });
  },
  update(
    id: string,
    request: UpdateGlobalConnectionValueRequestBody,
  ): Promise<AppConnectionWithoutSensitiveData> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<AppConnectionWithoutSensitiveData>(
      `/v1/custom-global-connections/${id}`,
      request,
    ).catch((error: any) => {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        return api.post<AppConnectionWithoutSensitiveData>(
          `/v1/global-connections/${id}`,
          request,
        );
      }
      throw error;
    });
  },
};
