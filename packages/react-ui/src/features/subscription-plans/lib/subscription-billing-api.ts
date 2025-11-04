import { api } from '@/lib/api'

export interface SubscriptionPlanPublic {
    id: string
    name: string
    description?: string
    monthlyPrice: number // in cents
    annualPrice: number // in cents
    features: any
    trialDays?: number
}

export interface CreateCheckoutSessionRequest {
    subscriptionPlanId: string
    billingCycle: 'monthly' | 'annual'
}

export const subscriptionBillingApi = {
    async getPlans(): Promise<SubscriptionPlanPublic[]> {
        return await api.get<SubscriptionPlanPublic[]>('/v1/subscription-plans')
    },

    async createCheckoutSession(request: CreateCheckoutSessionRequest): Promise<string> {
        const response = await api.post<{ url: string }>('/v1/subscription-plans/checkout', request)
        return response.url
    },

    async createPortalSession(): Promise<string> {
        const response = await api.post<{ url: string }>('/v1/subscription-plans/portal', {})
        return response.url
    },

    async syncSubscription(): Promise<{ success: boolean; message: string }> {
        return await api.post<{ success: boolean; message: string }>('/v1/subscription-plans/sync', {})
    },

    async syncCheckoutSession(sessionId: string): Promise<{ success: boolean; message: string }> {
        return await api.post<{ success: boolean; message: string }>('/v1/subscription-plans/sync-checkout', {
            sessionId,
        })
    },
    async syncFromPlan(): Promise<{ success: boolean; message: string }> {
        return await api.post<{ success: boolean; message: string }>('/v1/subscription-plans/sync-from-plan', {})
    },
    async updatePlatformFeatures(features: {
        projectRolesEnabled?: boolean;
        customRolesEnabled?: boolean;
        environmentsEnabled?: boolean;
        analyticsEnabled?: boolean;
        auditLogEnabled?: boolean;
        managePiecesEnabled?: boolean;
        manageTemplatesEnabled?: boolean;
        customAppearanceEnabled?: boolean;
        customDomainsEnabled?: boolean;
        globalConnectionsEnabled?: boolean;
        apiKeysEnabled?: boolean;
        ssoEnabled?: boolean;
        tablesEnabled?: boolean;
        todosEnabled?: boolean;
        agentsEnabled?: boolean;
        mcpsEnabled?: boolean;
    }): Promise<{ success: boolean; message: string }> {
        return await api.post<{ success: boolean; message: string }>('/v1/subscription-plans/update-platform-features', features)
    },
}

