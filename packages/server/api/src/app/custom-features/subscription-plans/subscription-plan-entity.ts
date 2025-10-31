import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
} from '../../database/database-common'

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

export interface SubscriptionPlanSchema {
    id: string
    created: Date
    updated: Date
    
    name: string
    description?: string
    isActive: boolean
    isDefault: boolean
    
    // Pricing
    monthlyPrice: number // in cents
    annualPrice: number // in cents
    stripeMonthlyPriceId?: string
    stripeAnnualPriceId?: string
    stripeProductId?: string
    
    // Features stored as JSON
    features: SubscriptionPlanFeatures
    
    // Metadata
    displayOrder?: number
    trialDays?: number
}

export const SubscriptionPlanEntity = new EntitySchema<SubscriptionPlanSchema>({
    name: 'subscription_plan',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        description: {
            type: String,
            nullable: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isDefault: {
            type: Boolean,
            default: false,
        },
        monthlyPrice: {
            type: Number,
            nullable: false,
            default: 0,
        },
        annualPrice: {
            type: Number,
            nullable: false,
            default: 0,
        },
        stripeMonthlyPriceId: {
            type: String,
            nullable: true,
        },
        stripeAnnualPriceId: {
            type: String,
            nullable: true,
        },
        stripeProductId: {
            type: String,
            nullable: true,
        },
        features: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: {},
        },
        displayOrder: {
            type: Number,
            nullable: true,
        },
        trialDays: {
            type: Number,
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_subscription_plan_active',
            columns: ['isActive'],
        },
        {
            name: 'idx_subscription_plan_default',
            columns: ['isDefault'],
        },
    ],
})

