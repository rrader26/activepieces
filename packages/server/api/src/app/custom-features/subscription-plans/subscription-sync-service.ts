import { FastifyBaseLogger } from 'fastify'
import { databaseConnection } from '../../database/database-connection'
import { subscriptionPlanService } from './subscription-plan-service'
import { subscriptionWebhookService } from './subscription-webhook-service'
import { system } from '../../helper/system/system'

export const subscriptionSyncService = (log: FastifyBaseLogger) => ({
    /**
     * Sync all platforms using a specific subscription plan
     */
    async syncPlatformsForPlan(subscriptionPlanId: string): Promise<void> {
        try {
            log.info({ subscriptionPlanId }, 'Syncing all platforms for subscription plan')
            
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                log.warn('Database not initialized, skipping subscription sync')
                return
            }

            // Get all platforms using this subscription plan
            const platforms = await connection.query(
                `SELECT "platformId", "stripeSubscriptionId", "stripeSubscriptionStatus", "stripeBillingCycle" 
                 FROM platform_subscription 
                 WHERE "subscriptionPlanId" = $1`,
                [subscriptionPlanId]
            )

            if (platforms.length === 0) {
                log.info({ subscriptionPlanId }, 'No platforms found using this subscription plan')
                return
            }

            // Get the subscription plan
            const plan = await subscriptionPlanService.getById(subscriptionPlanId)
            if (!plan) {
                log.warn({ subscriptionPlanId }, 'Subscription plan not found')
                return
            }

            // Sync each platform
            let syncedCount = 0
            let errorCount = 0

            for (const platform of platforms) {
                try {
                    const stripeSubscriptionId = platform.stripeSubscriptionId || 'manual'
                    const stripeSubscriptionStatus = platform.stripeSubscriptionStatus || 'active'
                    const stripeBillingCycle = platform.stripeBillingCycle || 'month'

                    await subscriptionWebhookService.applySubscriptionToPlatform(
                        platform.platformId,
                        plan,
                        stripeSubscriptionId,
                        stripeSubscriptionStatus,
                        stripeBillingCycle,
                        log
                    )
                    syncedCount++
                } catch (error) {
                    log.error({ error, platformId: platform.platformId, subscriptionPlanId }, 'Failed to sync platform subscription')
                    errorCount++
                }
            }

            log.info({ 
                subscriptionPlanId, 
                syncedCount, 
                errorCount, 
                total: platforms.length 
            }, 'Finished syncing platforms for subscription plan')
        } catch (error) {
            log.error({ error, subscriptionPlanId }, 'Error syncing platforms for subscription plan')
        }
    },

    /**
     * Sync a specific platform's subscription
     */
    async syncPlatform(platformId: string): Promise<void> {
        try {
            log.info({ platformId }, 'Syncing platform subscription')
            
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                log.warn('Database not initialized, skipping subscription sync')
                return
            }

            // Get platform subscription
            const platformSubscription = await connection.query(
                `SELECT "subscriptionPlanId", "stripeSubscriptionId", "stripeSubscriptionStatus", "stripeBillingCycle" 
                 FROM platform_subscription 
                 WHERE "platformId" = $1 LIMIT 1`,
                [platformId]
            )

            if (platformSubscription.length === 0 || !platformSubscription[0].subscriptionPlanId) {
                log.info({ platformId }, 'No subscription plan found for platform')
                return
            }

            const subscriptionPlanId = platformSubscription[0].subscriptionPlanId
            const stripeSubscriptionId = platformSubscription[0].stripeSubscriptionId || 'manual'
            const stripeSubscriptionStatus = platformSubscription[0].stripeSubscriptionStatus || 'active'
            const stripeBillingCycle = platformSubscription[0].stripeBillingCycle || 'month'

            // Get the subscription plan
            const plan = await subscriptionPlanService.getById(subscriptionPlanId)
            if (!plan) {
                log.warn({ platformId, subscriptionPlanId }, 'Subscription plan not found')
                return
            }

            // Apply subscription plan features to platform subscription
            await subscriptionWebhookService.applySubscriptionToPlatform(
                platformId,
                plan,
                stripeSubscriptionId,
                stripeSubscriptionStatus,
                stripeBillingCycle,
                log
            )

            log.info({ platformId, subscriptionPlanId }, 'Platform subscription synced successfully')
        } catch (error) {
            log.error({ error, platformId }, 'Error syncing platform subscription')
        }
    },

    /**
     * Sync all platforms (for periodic background job)
     */
    async syncAllPlatforms(): Promise<void> {
        try {
            log.info('Syncing all platform subscriptions')
            
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                log.warn('Database not initialized, skipping subscription sync')
                return
            }

            // Get all platforms with subscription plans
            const platforms = await connection.query(
                `SELECT "platformId", "subscriptionPlanId", "stripeSubscriptionId", "stripeSubscriptionStatus", "stripeBillingCycle" 
                 FROM platform_subscription 
                 WHERE "subscriptionPlanId" IS NOT NULL`
            )

            if (platforms.length === 0) {
                log.info('No platforms with subscription plans found')
                return
            }

            // Group by subscription plan ID for efficiency
            const planGroups = new Map<string, typeof platforms>()
            for (const platform of platforms) {
                const planId = platform.subscriptionPlanId
                if (!planGroups.has(planId)) {
                    planGroups.set(planId, [])
                }
                planGroups.get(planId)!.push(platform)
            }

            let totalSynced = 0
            let totalErrors = 0

            // Sync each group
            for (const [planId, platformList] of planGroups.entries()) {
                const plan = await subscriptionPlanService.getById(planId)
                if (!plan) {
                    log.warn({ planId }, 'Subscription plan not found, skipping platforms')
                    continue
                }

                for (const platform of platformList) {
                    try {
                        const stripeSubscriptionId = platform.stripeSubscriptionId || 'manual'
                        const stripeSubscriptionStatus = platform.stripeSubscriptionStatus || 'active'
                        const stripeBillingCycle = platform.stripeBillingCycle || 'month'

                        await subscriptionWebhookService.applySubscriptionToPlatform(
                            platform.platformId,
                            plan,
                            stripeSubscriptionId,
                            stripeSubscriptionStatus,
                            stripeBillingCycle,
                            log
                        )
                        totalSynced++
                    } catch (error) {
                        log.error({ error, platformId: platform.platformId, planId }, 'Failed to sync platform subscription')
                        totalErrors++
                    }
                }
            }

            log.info({ 
                totalSynced, 
                totalErrors, 
                total: platforms.length 
            }, 'Finished syncing all platform subscriptions')
        } catch (error) {
            log.error({ error }, 'Error syncing all platform subscriptions')
        }
    },
})

