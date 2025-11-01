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
  StartTrialParams,
} from '@activepieces/ee-shared';
import { PlatformPlan, PlatformBillingInformation } from '@activepieces/shared';

export const platformBillingApi = {
  async getSubscriptionInfo() {
    try {
      // Try custom subscription billing info first (works in all editions)
      return await api.get<PlatformBillingInformation>('/v1/subscription-plans/billing-info');
    } catch (error: any) {
      // Fallback to EE endpoint if available
      if (error?.response?.status !== 404) {
        throw error;
      }
      return await api.get<PlatformBillingInformation>('/v1/platform-billing/info');
    }
  },
  getPortalLink() {
    return api.post<string>('/v1/platform-billing/portal');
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
  startTrial(params: StartTrialParams) {
    return api.post<{ success: boolean }>(
      '/v1/platform-billing/start-trial',
      params,
    );
  },
  async listAiCreditsUsage(
    params: ListAICreditsUsageRequest,
  ): Promise<ListAICreditsUsageResponse> {
    try {
      // Try custom subscription plans endpoint first
      return await api.get<ListAICreditsUsageResponse>('/v1/subscription-plans/ai-credits-usage', params);
    } catch (error: any) {
      // Fallback to EE endpoint if custom one doesn't exist
      if (error?.response?.status === 404) {
        try {
          return await api.get<ListAICreditsUsageResponse>('/v1/platform-billing/ai-credits-usage', params);
        } catch (eeError: any) {
          // If EE endpoint also doesn't exist (404), return empty response
          if (eeError?.response?.status === 404) {
            return {
              data: [],
              next: null,
              previous: null,
            } as ListAICreditsUsageResponse;
          }
          throw eeError;
        }
      }
      throw error;
    }
  },
};
