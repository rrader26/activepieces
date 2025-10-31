import { AppSystemProp, WorkerSystemProp } from '@activepieces/server-shared'
import { assertNotNullOrUndefined } from '@activepieces/shared'
import Stripe from 'stripe'
import { FastifyBaseLogger } from 'fastify'
import { system } from '../../helper/system/system'
import { subscriptionPlanService } from './subscription-plan-service'
import { userIdentityService } from '../../authentication/user-identity/user-identity-service'
import { userService } from '../../user/user-service'
import { platformPlanService } from '../../ee/platform/platform-plan/platform-plan.service'

const frontendUrl = system.get(WorkerSystemProp.FRONTEND_URL)

export class SubscriptionCheckoutService {
    private getStripe(): Stripe | undefined {
        const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
        if (!stripeSecret) {
            return undefined
        }
        return new Stripe(stripeSecret, {
            apiVersion: '2025-05-28.basil',
        })
    }

    async getOrCreateStripeCustomer(userId: string, platformId: string, log: FastifyBaseLogger): Promise<string> {
        const stripe = this.getStripe()
        assertNotNullOrUndefined(stripe, 'Stripe is not configured')

        // Check if platform plan already has a Stripe customer ID
        const platformPlan = await platformPlanService(log).getOrCreateForPlatform(platformId)

        if (platformPlan.stripeCustomerId) {
            return platformPlan.stripeCustomerId
        }

        // Create new Stripe customer
        const user = await userService.getOneOrFail({ id: userId })
        const identity = await userIdentityService(log).getOneOrFail({ id: user.identityId })

        const customer = await stripe.customers.create({
            email: identity.email,
            name: `${identity.firstName} ${identity.lastName}`,
            description: `Platform ID: ${platformId}, User ID: ${userId}`,
            metadata: {
                platformId,
                userId,
            },
        })

        // Store customer ID in platform plan
        await platformPlanService(log).update({
            platformId,
            stripeCustomerId: customer.id,
        })

        return customer.id
    }

    async createCheckoutSession(
        userId: string,
        platformId: string,
        subscriptionPlanId: string,
        billingCycle: 'monthly' | 'annual',
        log: FastifyBaseLogger,
    ): Promise<string> {
        const stripe = this.getStripe()
        assertNotNullOrUndefined(stripe, 'Stripe is not configured')

        // Get subscription plan
        const plan = await subscriptionPlanService.getById(subscriptionPlanId)
        if (!plan || !plan.isActive) {
            throw new Error('Subscription plan not found or inactive')
        }

        // Get or create Stripe customer
        const customerId = await this.getOrCreateStripeCustomer(userId, platformId, log)

        // Get the appropriate price ID based on billing cycle
        const priceId = billingCycle === 'monthly' 
            ? plan.stripeMonthlyPriceId 
            : plan.stripeAnnualPriceId

        if (!priceId) {
            throw new Error(`No ${billingCycle} price configured for this plan`)
        }

        // Create checkout session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            subscription_data: {
                metadata: {
                    platformId,
                    userId,
                    subscriptionPlanId,
                    subscriptionPlanName: plan.name,
                },
            },
            allow_promotion_codes: true,
            success_url: `${frontendUrl}/platform/billing/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${frontendUrl}/platform/billing?canceled=true`,
            customer: customerId,
        })

        return session.url!
    }

    async createPortalSession(userId: string, platformId: string, log: FastifyBaseLogger): Promise<string> {
        const stripe = this.getStripe()
        assertNotNullOrUndefined(stripe, 'Stripe is not configured')

        // Get customer ID from platform plan
        const customerId = await this.getOrCreateStripeCustomer(userId, platformId, log)

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${frontendUrl}/platform/billing`,
        })

        return session.url
    }
}

export const subscriptionCheckoutService = new SubscriptionCheckoutService()

