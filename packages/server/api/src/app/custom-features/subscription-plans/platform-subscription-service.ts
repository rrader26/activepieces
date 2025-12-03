import { FastifyBaseLogger } from 'fastify'
import { apId } from '@activepieces/shared'
import { databaseConnection } from '../../database/database-connection'
import { PlatformSubscriptionSchema } from './platform-subscription-entity'

export interface PlatformSubscriptionData {
    id: string
    platformId: string
    subscriptionPlanId?: string | null
    planName?: string | null
    stripeCustomerId?: string | null
    stripeSubscriptionId?: string | null
    stripeSubscriptionStatus?: string | null
    stripeBillingCycle: string
    stripeSubscriptionStartDate?: number | null
    stripeSubscriptionEndDate?: number | null
    stripeSubscriptionCancelDate?: number | null
    stripePaymentMethod?: string | null
    activeFlowsLimit?: number | null
    userSeatsLimit?: number | null
    agentsLimit?: number | null
    mcpLimit?: number | null
    tablesLimit?: number | null
    includedAiCredits: number
    aiCreditsOverageLimit?: number | null
    aiCreditsOverageState?: string | null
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

export const platformSubscriptionService = (log: FastifyBaseLogger) => ({
    async getByPlatformId(platformId: string): Promise<PlatformSubscriptionData | null> {
        try {
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                return null
            }
            const result = await connection.query(
                `SELECT * FROM platform_subscription WHERE "platformId" = $1 LIMIT 1`,
                [platformId]
            )
            if (result.length > 0) {
                const row = result[0] as any
                // Ensure boolean fields are properly cast (PostgreSQL returns 't'/'f' or true/false)
                const subscription: PlatformSubscriptionData = {
                    ...row,
                    environmentsEnabled: row.environmentsEnabled === true || row.environmentsEnabled === 't' || row.environmentsEnabled === 'true',
                    analyticsEnabled: row.analyticsEnabled === true || row.analyticsEnabled === 't' || row.analyticsEnabled === 'true',
                    showPoweredBy: row.showPoweredBy !== false && row.showPoweredBy !== 'f' && row.showPoweredBy !== 'false',
                    auditLogEnabled: row.auditLogEnabled === true || row.auditLogEnabled === 't' || row.auditLogEnabled === 'true',
                    managePiecesEnabled: row.managePiecesEnabled === true || row.managePiecesEnabled === 't' || row.managePiecesEnabled === 'true',
                    manageTemplatesEnabled: row.manageTemplatesEnabled === true || row.manageTemplatesEnabled === 't' || row.manageTemplatesEnabled === 'true',
                    customAppearanceEnabled: row.customAppearanceEnabled === true || row.customAppearanceEnabled === 't' || row.customAppearanceEnabled === 'true',
                    customDomainsEnabled: row.customDomainsEnabled === true || row.customDomainsEnabled === 't' || row.customDomainsEnabled === 'true',
                    globalConnectionsEnabled: row.globalConnectionsEnabled === true || row.globalConnectionsEnabled === 't' || row.globalConnectionsEnabled === 'true',
                    projectRolesEnabled: row.projectRolesEnabled === true || row.projectRolesEnabled === 't' || row.projectRolesEnabled === 'true',
                    customRolesEnabled: row.customRolesEnabled === true || row.customRolesEnabled === 't' || row.customRolesEnabled === 'true',
                    apiKeysEnabled: row.apiKeysEnabled === true || row.apiKeysEnabled === 't' || row.apiKeysEnabled === 'true',
                    ssoEnabled: row.ssoEnabled === true || row.ssoEnabled === 't' || row.ssoEnabled === 'true',
                    tablesEnabled: row.tablesEnabled === true || row.tablesEnabled === 't' || row.tablesEnabled === 'true',
                    todosEnabled: row.todosEnabled === true || row.todosEnabled === 't' || row.todosEnabled === 'true',
                    agentsEnabled: row.agentsEnabled === true || row.agentsEnabled === 't' || row.agentsEnabled === 'true',
                    mcpsEnabled: row.mcpsEnabled === true || row.mcpsEnabled === 't' || row.mcpsEnabled === 'true',
                    pagesEnabled: row.pagesEnabled === true || row.pagesEnabled === 't' || row.pagesEnabled === 'true',
                    collectionsEnabled: row.collectionsEnabled === true || row.collectionsEnabled === 't' || row.collectionsEnabled === 'true',
                }
                log.debug({ platformId, analyticsEnabled: subscription.analyticsEnabled }, 'Retrieved platform subscription')
                return subscription
            }
            return null
        } catch (error) {
            log.warn(error, 'Could not get platform subscription')
            return null
        }
    },

    async upsert(data: Partial<PlatformSubscriptionData> & { platformId: string }): Promise<PlatformSubscriptionData> {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            throw new Error('Database connection not initialized')
        }

        const id = apId()
        const now = Math.floor(Date.now() / 1000)

        // Use INSERT ... ON CONFLICT for upsert
        await connection.query(
            `INSERT INTO platform_subscription (
                "id", "platformId", "created", "updated",
                "subscriptionPlanId", "planName",
                "stripeCustomerId", "stripeSubscriptionId", "stripeSubscriptionStatus", "stripeBillingCycle",
                "stripeSubscriptionStartDate", "stripeSubscriptionEndDate", "stripeSubscriptionCancelDate", "stripePaymentMethod",
                "activeFlowsLimit", "userSeatsLimit", "agentsLimit", "mcpLimit", "tablesLimit",
                "includedAiCredits", "aiCreditsOverageLimit", "aiCreditsOverageState",
                "environmentsEnabled", "analyticsEnabled", "showPoweredBy", "auditLogEnabled",
                "managePiecesEnabled", "manageTemplatesEnabled", "customAppearanceEnabled",
                "customDomainsEnabled", "globalConnectionsEnabled", "projectRolesEnabled", "customRolesEnabled",
                "apiKeysEnabled", "ssoEnabled", "tablesEnabled", "todosEnabled",
                "agentsEnabled", "mcpsEnabled"
            ) VALUES (
                $1, $2, to_timestamp($3), to_timestamp($3),
                $4, $5, $6, $7, $8, $9,
                $10, $11, $12, $13,
                $14, $15, $16, $17, $18,
                $19, $20, $21,
                $22, $23, $24, $25,
                $26, $27, $28,
                $29, $30, $31,
                $32, $33, $34, $35,
                $36, $37, $38, $39, $40
            )
            ON CONFLICT ("platformId") DO UPDATE SET
                "updated" = to_timestamp($3),
                "subscriptionPlanId" = COALESCE(EXCLUDED."subscriptionPlanId", platform_subscription."subscriptionPlanId"),
                "planName" = COALESCE(EXCLUDED."planName", platform_subscription."planName"),
                "stripeCustomerId" = COALESCE(EXCLUDED."stripeCustomerId", platform_subscription."stripeCustomerId"),
                "stripeSubscriptionId" = COALESCE(EXCLUDED."stripeSubscriptionId", platform_subscription."stripeSubscriptionId"),
                "stripeSubscriptionStatus" = COALESCE(EXCLUDED."stripeSubscriptionStatus", platform_subscription."stripeSubscriptionStatus"),
                "stripeBillingCycle" = COALESCE(EXCLUDED."stripeBillingCycle", platform_subscription."stripeBillingCycle"),
                "stripeSubscriptionStartDate" = COALESCE(EXCLUDED."stripeSubscriptionStartDate", platform_subscription."stripeSubscriptionStartDate"),
                "stripeSubscriptionEndDate" = COALESCE(EXCLUDED."stripeSubscriptionEndDate", platform_subscription."stripeSubscriptionEndDate"),
                "stripeSubscriptionCancelDate" = COALESCE(EXCLUDED."stripeSubscriptionCancelDate", platform_subscription."stripeSubscriptionCancelDate"),
                "stripePaymentMethod" = COALESCE(EXCLUDED."stripePaymentMethod", platform_subscription."stripePaymentMethod"),
                "activeFlowsLimit" = COALESCE(EXCLUDED."activeFlowsLimit", platform_subscription."activeFlowsLimit"),
                "userSeatsLimit" = COALESCE(EXCLUDED."userSeatsLimit", platform_subscription."userSeatsLimit"),
                "agentsLimit" = COALESCE(EXCLUDED."agentsLimit", platform_subscription."agentsLimit"),
                "mcpLimit" = COALESCE(EXCLUDED."mcpLimit", platform_subscription."mcpLimit"),
                "tablesLimit" = COALESCE(EXCLUDED."tablesLimit", platform_subscription."tablesLimit"),
                "includedAiCredits" = COALESCE(EXCLUDED."includedAiCredits", platform_subscription."includedAiCredits"),
                "aiCreditsOverageLimit" = COALESCE(EXCLUDED."aiCreditsOverageLimit", platform_subscription."aiCreditsOverageLimit"),
                "aiCreditsOverageState" = COALESCE(EXCLUDED."aiCreditsOverageState", platform_subscription."aiCreditsOverageState"),
                "environmentsEnabled" = COALESCE(EXCLUDED."environmentsEnabled", platform_subscription."environmentsEnabled"),
                "analyticsEnabled" = COALESCE(EXCLUDED."analyticsEnabled", platform_subscription."analyticsEnabled"),
                "showPoweredBy" = COALESCE(EXCLUDED."showPoweredBy", platform_subscription."showPoweredBy"),
                "auditLogEnabled" = COALESCE(EXCLUDED."auditLogEnabled", platform_subscription."auditLogEnabled"),
                "managePiecesEnabled" = COALESCE(EXCLUDED."managePiecesEnabled", platform_subscription."managePiecesEnabled"),
                "manageTemplatesEnabled" = COALESCE(EXCLUDED."manageTemplatesEnabled", platform_subscription."manageTemplatesEnabled"),
                "customAppearanceEnabled" = COALESCE(EXCLUDED."customAppearanceEnabled", platform_subscription."customAppearanceEnabled"),
                "customDomainsEnabled" = COALESCE(EXCLUDED."customDomainsEnabled", platform_subscription."customDomainsEnabled"),
                "globalConnectionsEnabled" = COALESCE(EXCLUDED."globalConnectionsEnabled", platform_subscription."globalConnectionsEnabled"),
                "projectRolesEnabled" = COALESCE(EXCLUDED."projectRolesEnabled", platform_subscription."projectRolesEnabled"),
                "customRolesEnabled" = COALESCE(EXCLUDED."customRolesEnabled", platform_subscription."customRolesEnabled"),
                "apiKeysEnabled" = COALESCE(EXCLUDED."apiKeysEnabled", platform_subscription."apiKeysEnabled"),
                "ssoEnabled" = COALESCE(EXCLUDED."ssoEnabled", platform_subscription."ssoEnabled"),
                "tablesEnabled" = COALESCE(EXCLUDED."tablesEnabled", platform_subscription."tablesEnabled"),
                "todosEnabled" = COALESCE(EXCLUDED."todosEnabled", platform_subscription."todosEnabled"),
                "agentsEnabled" = COALESCE(EXCLUDED."agentsEnabled", platform_subscription."agentsEnabled"),
                "mcpsEnabled" = COALESCE(EXCLUDED."mcpsEnabled", platform_subscription."mcpsEnabled"),
                "pagesEnabled" = COALESCE(EXCLUDED."pagesEnabled", platform_subscription."pagesEnabled"),
                "collectionsEnabled" = COALESCE(EXCLUDED."collectionsEnabled", platform_subscription."collectionsEnabled")`,
            [
                id,
                data.platformId,
                now,
                data.subscriptionPlanId ?? null,
                data.planName ?? null,
                data.stripeCustomerId ?? null,
                data.stripeSubscriptionId ?? null,
                data.stripeSubscriptionStatus ?? null,
                data.stripeBillingCycle ?? 'month',
                data.stripeSubscriptionStartDate ?? null,
                data.stripeSubscriptionEndDate ?? null,
                data.stripeSubscriptionCancelDate ?? null,
                data.stripePaymentMethod ?? null,
                data.activeFlowsLimit ?? null,
                data.userSeatsLimit ?? null,
                data.agentsLimit ?? null,
                data.mcpLimit ?? null,
                data.tablesLimit ?? null,
                data.includedAiCredits ?? 200,
                data.aiCreditsOverageLimit ?? null,
                data.aiCreditsOverageState ?? null,
                data.environmentsEnabled ?? false,
                data.analyticsEnabled ?? false,
                data.showPoweredBy ?? true,
                data.auditLogEnabled ?? false,
                data.managePiecesEnabled ?? false,
                data.manageTemplatesEnabled ?? false,
                data.customAppearanceEnabled ?? false,
                data.customDomainsEnabled ?? false,
                data.globalConnectionsEnabled ?? false,
                data.projectRolesEnabled ?? false,
                data.customRolesEnabled ?? false,
                data.apiKeysEnabled ?? false,
                data.ssoEnabled ?? false,
                data.tablesEnabled ?? false,
                data.todosEnabled ?? false,
                data.agentsEnabled ?? false,
                data.mcpsEnabled ?? false,
                data.pagesEnabled ?? false,
                data.collectionsEnabled ?? false,
            ]
        )

        const result = await this.getByPlatformId(data.platformId)
        if (!result) {
            throw new Error('Failed to create/update platform subscription')
        }
        return result
    },
})

