import { api } from '@/lib/api'

export interface SubscriptionPlanFeatures {
    tasksLimit?: number | null
    activeFlowsLimit?: number | null
    userSeatsLimit?: number | null
    projectsLimit?: number | null
    agentsLimit?: number | null
    mcpLimit?: number | null
    tablesLimit?: number | null
    includedAiCredits?: number | null
    aiCreditsOverageLimit?: number | null
    
    // Feature flags
    environmentsEnabled?: boolean
    analyticsEnabled?: boolean
    showPoweredBy?: boolean
    auditLogEnabled?: boolean
    embeddingEnabled?: boolean
    managePiecesEnabled?: boolean
    manageTemplatesEnabled?: boolean
    customAppearanceEnabled?: boolean
    manageProjectsEnabled?: boolean
    projectRolesEnabled?: boolean
    customDomainsEnabled?: boolean
    globalConnectionsEnabled?: boolean
    customRolesEnabled?: boolean
    apiKeysEnabled?: boolean
    ssoEnabled?: boolean
    tablesEnabled?: boolean
    todosEnabled?: boolean
    agentsEnabled?: boolean
    mcpsEnabled?: boolean
}

export interface SubscriptionPlan {
    id: string
    created: string
    updated: string
    name: string
    description?: string
    isActive: boolean
    isDefault: boolean
    monthlyPrice: number // in cents
    annualPrice: number // in cents
    stripeMonthlyPriceId?: string
    stripeAnnualPriceId?: string
    stripeProductId?: string
    features: SubscriptionPlanFeatures
    displayOrder?: number
    trialDays?: number
}

export interface CreateSubscriptionPlanRequest {
    name: string
    description?: string
    isActive?: boolean
    isDefault?: boolean
    monthlyPrice: number
    annualPrice: number
    features: SubscriptionPlanFeatures
    displayOrder?: number
    trialDays?: number
}

export interface UpdateSubscriptionPlanRequest extends Partial<CreateSubscriptionPlanRequest> {
    id: string
}

export const subscriptionPlanApi = {
    async getAll(): Promise<SubscriptionPlan[]> {
        const response = await api.get<SubscriptionPlan[]>('/v1/admin/subscription-plans')
        return response.data
    },

    async getActive(): Promise<SubscriptionPlan[]> {
        const response = await api.get<SubscriptionPlan[]>('/v1/admin/subscription-plans/active')
        return response.data
    },

    async getById(id: string): Promise<SubscriptionPlan> {
        const response = await api.get<SubscriptionPlan>(`/v1/admin/subscription-plans/${id}`)
        return response.data
    },

    async create(request: CreateSubscriptionPlanRequest): Promise<SubscriptionPlan> {
        const response = await api.post<SubscriptionPlan>('/v1/admin/subscription-plans', request)
        return response.data
    },

    async update(request: UpdateSubscriptionPlanRequest): Promise<SubscriptionPlan> {
        const response = await api.put<SubscriptionPlan>('/v1/admin/subscription-plans', request)
        return response.data
    },

    async delete(id: string): Promise<void> {
        await api.delete(`/v1/admin/subscription-plans/${id}`)
    },
}

