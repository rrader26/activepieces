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
    pagesEnabled?: boolean
    collectionsEnabled?: boolean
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
        return await api.get<SubscriptionPlan[]>('/v1/admin/subscription-plans')
    },

    async getActive(): Promise<SubscriptionPlan[]> {
        return await api.get<SubscriptionPlan[]>('/v1/admin/subscription-plans/active')
    },

    async getById(id: string): Promise<SubscriptionPlan> {
        return await api.get<SubscriptionPlan>(`/v1/admin/subscription-plans/${id}`)
    },

    async create(request: CreateSubscriptionPlanRequest): Promise<SubscriptionPlan> {
        return await api.post<SubscriptionPlan>('/v1/admin/subscription-plans', request)
    },

    async update(request: UpdateSubscriptionPlanRequest): Promise<SubscriptionPlan> {
        return await api.post<SubscriptionPlan>('/v1/admin/subscription-plans/update', request)
    },

    async delete(id: string): Promise<void> {
        return await api.delete<void>(`/v1/admin/subscription-plans/${id}`)
    },
}

