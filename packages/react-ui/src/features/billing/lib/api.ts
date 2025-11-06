import { api } from '@/lib/api';
import {
  ListAICreditsUsageRequest,
  ListAICreditsUsageResponse,
} from '@activepieces/common-ai';
import {
  CreateSubscriptionParams,
  ToggleAiCreditsOverageEnabledParams,
  SetAiCreditsOverageLimitParams,
  UpdateSubscriptionParams,
} from '@activepieces/ee-shared';
import { PlatformPlan, PlatformBillingInformation } from '@activepieces/shared';

export const platformBillingApi = {
  async getSubscriptionInfo(): Promise<PlatformBillingInformation> {
    // Try custom endpoint first, fallback to EE endpoint
    try {
      return await api.get<PlatformBillingInformation>('/v1/subscription-plans/billing-info');
    } catch (error: any) {
      // If custom endpoint returns 404, try EE endpoint
      if (error?.response?.status === 404) {
        return await api.get<PlatformBillingInformation>('/v1/platform-billing/info');
      }
      throw error;
    }
  },
  async getPortalLink() {
    // Try custom subscription plans endpoint first (for COMMUNITY edition)
    try {
      const response = await api.post<{ url: string }>('/v1/subscription-plans/portal', {});
      return response.url;
    } catch (error: any) {
      // If custom endpoint returns 404, try EE endpoint
      if (error?.response?.status === 404) {
        return await api.post<string>('/v1/platform-billing/portal');
      }
      throw error;
    }
  },
  updateSubscription(params: UpdateSubscriptionParams) {
    return api.post<string>('/v1/platform-billing/update-subscription', params);
  },
  createSubscription(params: CreateSubscriptionParams) {
    return api.post<string>('/v1/platform-billing/create-subscription', params);
  },
  setAiCreditsOverageLimit(params: SetAiCreditsOverageLimitParams) {
    return api.post<PlatformPlan>(
      '/v1/platform-billing/set-ai-credits-overage-limit',
      params,
    );
  },
  toggleAiCreditsOverageEnabled(params: ToggleAiCreditsOverageEnabledParams) {
    return api.post<PlatformPlan>(
      '/v1/platform-billing/update-ai-overage-state',
      params,
    );
  },
  async listAiCreditsUsage(
    params: ListAICreditsUsageRequest,
  ): Promise<ListAICreditsUsageResponse> {
    // Try custom endpoint first, fallback to EE endpoint
    try {
      return await api.get<ListAICreditsUsageResponse>('/v1/subscription-plans/ai-credits-usage', params);
    } catch (error: any) {
      // If custom endpoint returns 404, try EE endpoint
      if (error?.response?.status === 404) {
        return await api.get<ListAICreditsUsageResponse>('/v1/platform-billing/ai-credits-usage', params);
      }
      throw error;
    }
  },
};
