import { AppSystemProp, WorkerSystemProp } from '@activepieces/server-shared'
import { assertNotNullOrUndefined } from '@activepieces/shared'
import Stripe from 'stripe'
import { FastifyBaseLogger } from 'fastify'
import { system } from '../../helper/system/system'
import { subscriptionPlanService } from './subscription-plan-service'
import { platformPlanService } from '../../ee/platform/platform-plan/platform-plan.service'
import { platformService } from '../../platform/platform.service'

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

        // Apply subscription features to platform plan
        await this.applySubscriptionToPlatform(platformId, plan, subscription.id, subscription.status, log)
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

        // Update platform plan with subscription features
        await this.applySubscriptionToPlatform(platformId, plan, subscription.id, subscription.status, log)
    }

    async handleSubscriptionDeleted(subscription: Stripe.Subscription, log: FastifyBaseLogger): Promise<void> {
        const platformId = subscription.metadata.platformId

        if (!platformId) {
            log.warn('Missing platformId in subscription metadata')
            return
        }

        // Update subscription cancel date
        await platformPlanService(log).update({
            platformId,
            stripeSubscriptionCancelDate: Math.floor(Date.now() / 1000),
            stripeSubscriptionId: undefined,
            stripeSubscriptionStatus: undefined,
            // Reset limits to defaults (undefined for unlimited, or set specific defaults)
            tasksLimit: undefined,
            activeFlowsLimit: 2, // Default free tier
            userSeatsLimit: undefined,
            projectsLimit: undefined,
            agentsLimit: undefined,
            mcpLimit: undefined,
            tablesLimit: undefined,
            includedAiCredits: 200, // Default free tier
            // Reset feature flags to defaults
            environmentsEnabled: false,
            analyticsEnabled: false,
            auditLogEnabled: false,
            embeddingEnabled: false,
            managePiecesEnabled: false,
            manageTemplatesEnabled: false,
            customAppearanceEnabled: false,
            manageProjectsEnabled: false,
            projectRolesEnabled: false,
            customDomainsEnabled: false,
            globalConnectionsEnabled: false,
            customRolesEnabled: false,
            apiKeysEnabled: false,
            ssoEnabled: false,
            tablesEnabled: false,
            todosEnabled: false,
            agentsEnabled: false,
            mcpsEnabled: false,
        })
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
        const cancelDate = subscription.canceled_at ? subscription.canceled_at : undefined

        await platformPlanService(log).update({
            platformId,
            stripeSubscriptionStartDate: startDate,
            stripeSubscriptionEndDate: endDate,
            stripeSubscriptionCancelDate: cancelDate,
            stripePaymentMethod: subscription.default_payment_method as string ?? undefined,
        })
    }

    private async applySubscriptionToPlatform(
        platformId: string,
        plan: any,
        stripeSubscriptionId: string,
        stripeStatus: string,
        log: FastifyBaseLogger,
    ): Promise<void> {
        const features = plan.features || {}

        // Map Stripe status to our subscription status
        const stripeSubscriptionStatus = stripeStatus as any

        // Update platform plan with subscription features
        await platformPlanService(log).update({
            platformId,
            stripeSubscriptionId,
            stripeSubscriptionStatus: stripeSubscriptionStatus as any,
            // Apply limits from subscription plan
            tasksLimit: features.tasksLimit !== undefined ? features.tasksLimit : null,
            activeFlowsLimit: features.activeFlowsLimit !== undefined ? features.activeFlowsLimit : null,
            userSeatsLimit: features.userSeatsLimit !== undefined ? features.userSeatsLimit : null,
            projectsLimit: features.projectsLimit !== undefined ? features.projectsLimit : null,
            agentsLimit: features.agentsLimit !== undefined ? features.agentsLimit : null,
            mcpLimit: features.mcpLimit !== undefined ? features.mcpLimit : null,
            tablesLimit: features.tablesLimit !== undefined ? features.tablesLimit : null,
            includedAiCredits: features.includedAiCredits !== undefined ? features.includedAiCredits : 0,
            aiCreditsOverageLimit: features.aiCreditsOverageLimit !== undefined ? features.aiCreditsOverageLimit : null,
            // Apply feature flags from subscription plan
            environmentsEnabled: features.environmentsEnabled ?? false,
            analyticsEnabled: features.analyticsEnabled ?? false,
            auditLogEnabled: features.auditLogEnabled ?? false,
            embeddingEnabled: features.embeddingEnabled ?? false,
            managePiecesEnabled: features.managePiecesEnabled ?? false,
            manageTemplatesEnabled: features.manageTemplatesEnabled ?? false,
            customAppearanceEnabled: features.customAppearanceEnabled ?? false,
            manageProjectsEnabled: features.manageProjectsEnabled ?? false,
            projectRolesEnabled: features.projectRolesEnabled ?? false,
            customDomainsEnabled: features.customDomainsEnabled ?? false,
            globalConnectionsEnabled: features.globalConnectionsEnabled ?? false,
            customRolesEnabled: features.customRolesEnabled ?? false,
            apiKeysEnabled: features.apiKeysEnabled ?? false,
            ssoEnabled: features.ssoEnabled ?? false,
            tablesEnabled: features.tablesEnabled ?? false,
            todosEnabled: features.todosEnabled ?? false,
            agentsEnabled: features.agentsEnabled ?? false,
            mcpsEnabled: features.mcpsEnabled ?? false,
        })
    }
}

export const subscriptionWebhookService = new SubscriptionWebhookService()

