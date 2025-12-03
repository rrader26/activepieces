import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
} from '../../database/database-common'

export interface PlatformSubscriptionSchema {
    id: string
    created: Date
    updated: Date
    
    platformId: string
    subscriptionPlanId?: string | null
    planName?: string | null
    
    // Stripe information
    stripeCustomerId?: string | null
    stripeSubscriptionId?: string | null
    stripeSubscriptionStatus?: string | null
    stripeBillingCycle: string
    stripeSubscriptionStartDate?: number | null
    stripeSubscriptionEndDate?: number | null
    stripeSubscriptionCancelDate?: number | null
    stripePaymentMethod?: string | null
    
    // Limits (from subscription plan features)
    activeFlowsLimit?: number | null
    userSeatsLimit?: number | null
    agentsLimit?: number | null
    mcpLimit?: number | null
    tablesLimit?: number | null
    includedAiCredits: number
    aiCreditsOverageLimit?: number | null
    aiCreditsOverageState?: string | null
    
    // Feature flags (from subscription plan features)
    environmentsEnabled: boolean
    analyticsEnabled: boolean
    showPoweredBy: boolean
    auditLogEnabled: boolean
    managePiecesEnabled: boolean
    manageTemplatesEnabled: boolean
    customAppearanceEnabled: boolean
    customDomainsEnabled: boolean
    globalConnectionsEnabled: boolean
    projectRolesEnabled: boolean
    customRolesEnabled: boolean
    apiKeysEnabled: boolean
    ssoEnabled: boolean
    tablesEnabled: boolean
    todosEnabled: boolean
    agentsEnabled: boolean
    mcpsEnabled: boolean
    pagesEnabled: boolean
    collectionsEnabled: boolean
}

export const PlatformSubscriptionEntity = new EntitySchema<PlatformSubscriptionSchema>({
    name: 'platform_subscription',
    columns: {
        ...BaseColumnSchemaPart,
        platformId: ApIdSchema,
        subscriptionPlanId: {
            ...ApIdSchema,
            nullable: true,
        },
        planName: {
            type: String,
            nullable: true,
        },
        stripeCustomerId: {
            type: String,
            nullable: true,
        },
        stripeSubscriptionId: {
            type: String,
            nullable: true,
        },
        stripeSubscriptionStatus: {
            type: String,
            nullable: true,
        },
        stripeBillingCycle: {
            type: String,
            default: 'month',
        },
        stripeSubscriptionStartDate: {
            type: Number,
            nullable: true,
        },
        stripeSubscriptionEndDate: {
            type: Number,
            nullable: true,
        },
        stripeSubscriptionCancelDate: {
            type: Number,
            nullable: true,
        },
        stripePaymentMethod: {
            type: String,
            nullable: true,
        },
        activeFlowsLimit: {
            type: Number,
            nullable: true,
        },
        userSeatsLimit: {
            type: Number,
            nullable: true,
        },
        agentsLimit: {
            type: Number,
            nullable: true,
        },
        mcpLimit: {
            type: Number,
            nullable: true,
        },
        tablesLimit: {
            type: Number,
            nullable: true,
        },
        includedAiCredits: {
            type: Number,
            default: 200,
        },
        aiCreditsOverageLimit: {
            type: Number,
            nullable: true,
        },
        aiCreditsOverageState: {
            type: String,
            nullable: true,
        },
        environmentsEnabled: {
            type: Boolean,
            default: false,
        },
        analyticsEnabled: {
            type: Boolean,
            default: false,
        },
        showPoweredBy: {
            type: Boolean,
            default: true,
        },
        auditLogEnabled: {
            type: Boolean,
            default: false,
        },
        managePiecesEnabled: {
            type: Boolean,
            default: false,
        },
        manageTemplatesEnabled: {
            type: Boolean,
            default: false,
        },
        customAppearanceEnabled: {
            type: Boolean,
            default: false,
        },
        customDomainsEnabled: {
            type: Boolean,
            default: false,
        },
        globalConnectionsEnabled: {
            type: Boolean,
            default: false,
        },
        projectRolesEnabled: {
            type: Boolean,
            default: false,
        },
        customRolesEnabled: {
            type: Boolean,
            default: false,
        },
        apiKeysEnabled: {
            type: Boolean,
            default: false,
        },
        ssoEnabled: {
            type: Boolean,
            default: false,
        },
        tablesEnabled: {
            type: Boolean,
            default: false,
        },
        todosEnabled: {
            type: Boolean,
            default: false,
        },
        agentsEnabled: {
            type: Boolean,
            default: false,
        },
        mcpsEnabled: {
            type: Boolean,
            default: false,
        },
        pagesEnabled: {
            type: Boolean,
            default: false,
        },
        collectionsEnabled: {
            type: Boolean,
            default: false,
        },
    },
    indices: [
        {
            name: 'idx_platform_subscription_platform_id',
            columns: ['platformId'],
            unique: true,
        },
        {
            name: 'idx_platform_subscription_plan_id',
            columns: ['subscriptionPlanId'],
        },
    ],
})

