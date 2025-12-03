import { AppSystemProp, WorkerSystemProp } from '@activepieces/server-shared'
import { assertNotNullOrUndefined, apId } from '@activepieces/shared'
import Stripe from 'stripe'
import { FastifyBaseLogger } from 'fastify'
import { system } from '../../helper/system/system'
import { subscriptionPlanService } from './subscription-plan-service'
import { databaseConnection } from '../../database/database-connection'

export class SubscriptionWebhookService {
    private getStripe(): Stripe | undefined {
        const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
        if (!stripeSecret) {
            return undefined
        }
        return new Stripe(stripeSecret, {
            apiVersion: '2025-05-28.basil',
        })
    }

    async handleSubscriptionCreated(subscription: Stripe.Subscription, log: FastifyBaseLogger): Promise<void> {
        const platformId = subscription.metadata.platformId
        const subscriptionPlanId = subscription.metadata.subscriptionPlanId

        if (!platformId || !subscriptionPlanId) {
            log.warn('Missing platformId or subscriptionPlanId in subscription metadata')
            return
        }

        // Get subscription plan
        const plan = await subscriptionPlanService.getById(subscriptionPlanId)
        if (!plan) {
            log.warn(`Subscription plan ${subscriptionPlanId} not found`)
            return
        }

        // Update subscription dates
        await this.updateSubscriptionDates(subscription, platformId, log)

        // Get billing cycle from metadata or determine from subscription
        const billingCycle = subscription.metadata.billingCycle || this.getBillingCycleFromSubscription(subscription)

        // Apply subscription features to platform plan
        await this.applySubscriptionToPlatform(platformId, plan, subscription.id, subscription.status, billingCycle, log)
    }

    async handleSubscriptionUpdated(subscription: Stripe.Subscription, log: FastifyBaseLogger): Promise<void> {
        const platformId = subscription.metadata.platformId
        const subscriptionPlanId = subscription.metadata.subscriptionPlanId

        if (!platformId || !subscriptionPlanId) {
            log.warn('Missing platformId or subscriptionPlanId in subscription metadata')
            return
        }

        // Get subscription plan
        const plan = await subscriptionPlanService.getById(subscriptionPlanId)
        if (!plan) {
            log.warn(`Subscription plan ${subscriptionPlanId} not found`)
            return
        }

        // Update subscription dates
        await this.updateSubscriptionDates(subscription, platformId, log)

        // Get billing cycle from metadata or determine from subscription
        const billingCycle = subscription.metadata.billingCycle || this.getBillingCycleFromSubscription(subscription)

        // Update platform plan with subscription features
        await this.applySubscriptionToPlatform(platformId, plan, subscription.id, subscription.status, billingCycle, log)
    }

    async handleSubscriptionDeleted(subscription: Stripe.Subscription, log: FastifyBaseLogger): Promise<void> {
        const platformId = subscription.metadata.platformId

        if (!platformId) {
            log.warn('Missing platformId in subscription metadata')
            return
        }

        // Update subscription cancel date using raw SQL
        await this.updatePlatformPlanRaw(platformId, {
            stripeSubscriptionCancelDate: Math.floor(Date.now() / 1000),
            stripeSubscriptionId: null,
            stripeSubscriptionStatus: null,
            subscriptionPlanId: null,
            planName: null,
            // Reset limits to defaults (tasksLimit doesn't exist in platform_subscription table)
            activeFlowsLimit: 2, // Default free tier
            userSeatsLimit: null,
            agentsLimit: null,
            mcpLimit: null,
            tablesLimit: null,
            includedAiCredits: 200, // Default free tier
            // Reset feature flags to defaults
            environmentsEnabled: false,
            analyticsEnabled: false,
            auditLogEnabled: false,
            managePiecesEnabled: false,
            manageTemplatesEnabled: false,
            customAppearanceEnabled: false,
            customDomainsEnabled: false,
            globalConnectionsEnabled: false,
            projectRolesEnabled: false,
            customRolesEnabled: false,
            apiKeysEnabled: false,
            ssoEnabled: false,
            tablesEnabled: false,
            todosEnabled: false,
            agentsEnabled: false,
            mcpsEnabled: false,
            pagesEnabled: false,
            collectionsEnabled: false,
        }, log)
    }

    private async updateSubscriptionDates(
        subscription: Stripe.Subscription,
        platformId: string,
        log: FastifyBaseLogger,
    ): Promise<void> {
        // Access subscription period dates from the subscription object
        // Stripe Subscription has these as direct properties, but TypeScript types may not expose them
        const subscriptionAny = subscription as any
        const startDate = subscriptionAny.current_period_start ?? Math.floor(Date.now() / 1000)
        const endDate = subscriptionAny.current_period_end ?? Math.floor(Date.now() / 1000)
        const cancelDate = subscription.canceled_at ? subscription.canceled_at : null
        const paymentMethod = subscription.default_payment_method ? (subscription.default_payment_method as string) : null

        await this.updatePlatformPlanRaw(platformId, {
            stripeSubscriptionStartDate: startDate,
            stripeSubscriptionEndDate: endDate,
            stripeSubscriptionCancelDate: cancelDate,
            stripePaymentMethod: paymentMethod,
        }, log)
    }

    private getBillingCycleFromSubscription(subscription: Stripe.Subscription): string {
        // Try to determine billing cycle from subscription
        if (subscription.items.data.length > 0) {
            const interval = subscription.items.data[0].price.recurring?.interval
            if (interval === 'year') return 'annual'
            if (interval === 'month') return 'monthly'
        }
        return 'monthly' // Default
    }

    async applySubscriptionToPlatform(
        platformId: string,
        plan: any,
        stripeSubscriptionId: string,
        stripeStatus: string,
        billingCycle: string,
        log: FastifyBaseLogger,
    ): Promise<void> {
        const features = plan.features || {}

        // Map Stripe status to our subscription status
        const stripeSubscriptionStatus = stripeStatus as any

        // Update platform plan with subscription features using raw SQL
        // Store subscription plan ID and name
        await this.updatePlatformPlanRaw(platformId, {
            subscriptionPlanId: plan.id,
            planName: plan.name,
            stripeSubscriptionId,
            stripeSubscriptionStatus,
            stripeBillingCycle: billingCycle,
            // Apply limits from subscription plan (tasksLimit doesn't exist in platform_subscription table)
            activeFlowsLimit: features.activeFlowsLimit !== undefined ? features.activeFlowsLimit : null,
            userSeatsLimit: features.userSeatsLimit !== undefined ? features.userSeatsLimit : null,
            agentsLimit: features.agentsLimit !== undefined ? features.agentsLimit : null,
            mcpLimit: features.mcpLimit !== undefined ? features.mcpLimit : null,
            tablesLimit: features.tablesLimit !== undefined ? features.tablesLimit : null,
            includedAiCredits: features.includedAiCredits !== undefined ? features.includedAiCredits : 0,
            aiCreditsOverageLimit: features.aiCreditsOverageLimit !== undefined ? features.aiCreditsOverageLimit : null,
            // Apply feature flags from subscription plan
            environmentsEnabled: features.environmentsEnabled ?? false,
            analyticsEnabled: features.analyticsEnabled ?? false,
            auditLogEnabled: features.auditLogEnabled ?? false,
            managePiecesEnabled: features.managePiecesEnabled ?? false,
            manageTemplatesEnabled: features.manageTemplatesEnabled ?? false,
            customAppearanceEnabled: features.customAppearanceEnabled ?? false,
            customDomainsEnabled: features.customDomainsEnabled ?? false,
            globalConnectionsEnabled: features.globalConnectionsEnabled ?? false,
            projectRolesEnabled: features.projectRolesEnabled ?? false,
            customRolesEnabled: features.customRolesEnabled ?? false,
            apiKeysEnabled: features.apiKeysEnabled ?? false,
            ssoEnabled: features.ssoEnabled ?? false,
            tablesEnabled: features.tablesEnabled ?? false,
            todosEnabled: features.todosEnabled ?? false,
            agentsEnabled: features.agentsEnabled ?? false,
            mcpsEnabled: features.mcpsEnabled ?? false,
            pagesEnabled: features.pagesEnabled ?? false,
            collectionsEnabled: features.collectionsEnabled ?? false,
        }, log)
    }

    // Helper to upsert platform plan using raw SQL (works in COMMUNITY edition)
    private async updatePlatformPlanRaw(
        platformId: string,
        updates: {
            subscriptionPlanId?: string | null
            planName?: string | null
            stripeSubscriptionId?: string | null
            stripeSubscriptionStatus?: string | null
            stripeSubscriptionStartDate?: number | null
            stripeSubscriptionEndDate?: number | null
            stripeSubscriptionCancelDate?: number | null
            stripePaymentMethod?: string | null
            stripeBillingCycle?: string | null
            activeFlowsLimit?: number | null
            userSeatsLimit?: number | null
            agentsLimit?: number | null
            mcpLimit?: number | null
            tablesLimit?: number | null
            includedAiCredits?: number | null
            aiCreditsOverageLimit?: number | null
            environmentsEnabled?: boolean
            analyticsEnabled?: boolean
            auditLogEnabled?: boolean
            managePiecesEnabled?: boolean
            manageTemplatesEnabled?: boolean
            customAppearanceEnabled?: boolean
            customDomainsEnabled?: boolean
            globalConnectionsEnabled?: boolean
            projectRolesEnabled?: boolean
            customRolesEnabled?: boolean
            apiKeysEnabled?: boolean
            ssoEnabled?: boolean
            tablesEnabled?: boolean
            todosEnabled?: boolean
            agentsEnabled?: boolean
            mcpsEnabled?: boolean
            pagesEnabled?: boolean
            collectionsEnabled?: boolean
        },
        log: FastifyBaseLogger,
    ): Promise<void> {
        try {
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                log.warn('Database not initialized, skipping platform plan update')
                return
            }

            // Build UPDATE query dynamically based on provided fields
            const setClauses: string[] = []
            const values: any[] = []
            let paramIndex = 1

            if (updates.subscriptionPlanId !== undefined) {
                setClauses.push(`"subscriptionPlanId" = $${paramIndex++}`)
                values.push(updates.subscriptionPlanId)
            }
            if (updates.planName !== undefined) {
                setClauses.push(`"planName" = $${paramIndex++}`)
                values.push(updates.planName)
            }
            if (updates.stripeSubscriptionId !== undefined) {
                setClauses.push(`"stripeSubscriptionId" = $${paramIndex++}`)
                values.push(updates.stripeSubscriptionId)
            }
            if (updates.stripeSubscriptionStatus !== undefined) {
                setClauses.push(`"stripeSubscriptionStatus" = $${paramIndex++}`)
                values.push(updates.stripeSubscriptionStatus)
            }
            if (updates.stripeSubscriptionStartDate !== undefined) {
                setClauses.push(`"stripeSubscriptionStartDate" = $${paramIndex++}`)
                values.push(updates.stripeSubscriptionStartDate)
            }
            if (updates.stripeSubscriptionEndDate !== undefined) {
                setClauses.push(`"stripeSubscriptionEndDate" = $${paramIndex++}`)
                values.push(updates.stripeSubscriptionEndDate)
            }
            if (updates.stripeSubscriptionCancelDate !== undefined) {
                setClauses.push(`"stripeSubscriptionCancelDate" = $${paramIndex++}`)
                values.push(updates.stripeSubscriptionCancelDate)
            }
            if (updates.stripePaymentMethod !== undefined) {
                setClauses.push(`"stripePaymentMethod" = $${paramIndex++}`)
                values.push(updates.stripePaymentMethod)
            }
            if (updates.stripeBillingCycle !== undefined) {
                setClauses.push(`"stripeBillingCycle" = $${paramIndex++}`)
                values.push(updates.stripeBillingCycle)
            }
            if (updates.activeFlowsLimit !== undefined) {
                setClauses.push(`"activeFlowsLimit" = $${paramIndex++}`)
                values.push(updates.activeFlowsLimit)
            }
            if (updates.userSeatsLimit !== undefined) {
                setClauses.push(`"userSeatsLimit" = $${paramIndex++}`)
                values.push(updates.userSeatsLimit)
            }
            if (updates.agentsLimit !== undefined) {
                setClauses.push(`"agentsLimit" = $${paramIndex++}`)
                values.push(updates.agentsLimit)
            }
            if (updates.mcpLimit !== undefined) {
                setClauses.push(`"mcpLimit" = $${paramIndex++}`)
                values.push(updates.mcpLimit)
            }
            if (updates.tablesLimit !== undefined) {
                setClauses.push(`"tablesLimit" = $${paramIndex++}`)
                values.push(updates.tablesLimit)
            }
            if (updates.includedAiCredits !== undefined) {
                setClauses.push(`"includedAiCredits" = $${paramIndex++}`)
                values.push(updates.includedAiCredits)
            }
            if (updates.aiCreditsOverageLimit !== undefined) {
                setClauses.push(`"aiCreditsOverageLimit" = $${paramIndex++}`)
                values.push(updates.aiCreditsOverageLimit)
            }
            if (updates.environmentsEnabled !== undefined) {
                setClauses.push(`"environmentsEnabled" = $${paramIndex++}`)
                values.push(updates.environmentsEnabled)
            }
            if (updates.analyticsEnabled !== undefined) {
                setClauses.push(`"analyticsEnabled" = $${paramIndex++}`)
                values.push(updates.analyticsEnabled)
            }
            if (updates.auditLogEnabled !== undefined) {
                setClauses.push(`"auditLogEnabled" = $${paramIndex++}`)
                values.push(updates.auditLogEnabled)
            }
            if (updates.managePiecesEnabled !== undefined) {
                setClauses.push(`"managePiecesEnabled" = $${paramIndex++}`)
                values.push(updates.managePiecesEnabled)
            }
            if (updates.manageTemplatesEnabled !== undefined) {
                setClauses.push(`"manageTemplatesEnabled" = $${paramIndex++}`)
                values.push(updates.manageTemplatesEnabled)
            }
            if (updates.customAppearanceEnabled !== undefined) {
                setClauses.push(`"customAppearanceEnabled" = $${paramIndex++}`)
                values.push(updates.customAppearanceEnabled)
            }
            if (updates.customDomainsEnabled !== undefined) {
                setClauses.push(`"customDomainsEnabled" = $${paramIndex++}`)
                values.push(updates.customDomainsEnabled)
            }
            if (updates.globalConnectionsEnabled !== undefined) {
                setClauses.push(`"globalConnectionsEnabled" = $${paramIndex++}`)
                values.push(updates.globalConnectionsEnabled)
            }
            if (updates.projectRolesEnabled !== undefined) {
                setClauses.push(`"projectRolesEnabled" = $${paramIndex++}`)
                values.push(updates.projectRolesEnabled)
            }
            if (updates.customRolesEnabled !== undefined) {
                setClauses.push(`"customRolesEnabled" = $${paramIndex++}`)
                values.push(updates.customRolesEnabled)
            }
            if (updates.apiKeysEnabled !== undefined) {
                setClauses.push(`"apiKeysEnabled" = $${paramIndex++}`)
                values.push(updates.apiKeysEnabled)
            }
            if (updates.ssoEnabled !== undefined) {
                setClauses.push(`"ssoEnabled" = $${paramIndex++}`)
                values.push(updates.ssoEnabled)
            }
            if (updates.tablesEnabled !== undefined) {
                setClauses.push(`"tablesEnabled" = $${paramIndex++}`)
                values.push(updates.tablesEnabled)
            }
            if (updates.todosEnabled !== undefined) {
                setClauses.push(`"todosEnabled" = $${paramIndex++}`)
                values.push(updates.todosEnabled)
            }
            if (updates.agentsEnabled !== undefined) {
                setClauses.push(`"agentsEnabled" = $${paramIndex++}`)
                values.push(updates.agentsEnabled)
            }
            if (updates.mcpsEnabled !== undefined) {
                setClauses.push(`"mcpsEnabled" = $${paramIndex++}`)
                values.push(updates.mcpsEnabled)
            }

            if (setClauses.length === 0) {
                log.warn('No fields to update in platform plan')
                return
            }

            // Use INSERT ... ON CONFLICT DO UPDATE pattern for upsert
            const id = apId()
            
            // Extract field names from setClauses for INSERT
            const updateFields = setClauses.map(c => {
                const field = c.split(' = ')[0].trim()
                // Ensure field is properly quoted
                return field.startsWith('"') ? field : `"${field.replace(/"/g, '')}"`
            })
            
            // Build INSERT field list (all fields we're updating, plus id and platformId)
            const insertFields = ['id', '"platformId"', ...updateFields, 'updated']
            
            // Build VALUES placeholders
            let paramCounter = 1
            const insertValues: any[] = [id, platformId]
            const valuePlaceholders: string[] = [`$${paramCounter++}`, `$${paramCounter++}`]
            
            // Add values from the updates
            for (const clause of setClauses) {
                const valueIndex = setClauses.indexOf(clause)
                insertValues.push(values[valueIndex])
                valuePlaceholders.push(`$${paramCounter++}`)
            }
            valuePlaceholders.push('now()')
            
            // Build conflict update clause using EXCLUDED
            const conflictUpdate = setClauses.map(c => {
                const field = c.split(' = ')[0].trim()
                return `${field} = EXCLUDED.${field}`
            })
            conflictUpdate.push('updated = now()')
            
            const upsertQuery = `
                INSERT INTO platform_subscription (${insertFields.join(', ')})
                VALUES (${valuePlaceholders.join(', ')})
                ON CONFLICT ("platformId") DO UPDATE SET
                    ${conflictUpdate.join(', ')}
            `

            await connection.query(upsertQuery, insertValues)
            log.info({ platformId, updates }, 'Upserted platform subscription via webhook')
        } catch (error) {
            log.error(error, 'Failed to update platform subscription via webhook')
            // Don't throw - webhook should not fail if platform_subscription table doesn't exist
        }
    }
}

export const subscriptionWebhookService = new SubscriptionWebhookService()

