import { api } from '@/lib/api';
import { PlatformAnalyticsReport } from '@activepieces/shared';

export const customAnalyticsApi = {
  get(): Promise<PlatformAnalyticsReport> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.get<PlatformAnalyticsReport>('/v1/custom-analytics').catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.get<PlatformAnalyticsReport>('/v1/analytics');
      }
      throw error;
    });
  },
  refresh(): Promise<PlatformAnalyticsReport> {
    // Try custom endpoint first, fallback to EE endpoint
    return api.post<PlatformAnalyticsReport>('/v1/custom-analytics').catch((error: any) => {
      if (error?.response?.status === 404) {
        return api.post<PlatformAnalyticsReport>('/v1/analytics');
      }
      throw error;
    });
  },
};

