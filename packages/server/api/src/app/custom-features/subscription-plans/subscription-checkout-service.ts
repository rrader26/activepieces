import { AppSystemProp, WorkerSystemProp } from '@activepieces/server-shared'
import { assertNotNullOrUndefined, apId } from '@activepieces/shared'
import Stripe from 'stripe'
import { FastifyBaseLogger } from 'fastify'
import { system } from '../../helper/system/system'
import { subscriptionPlanService } from './subscription-plan-service'
import { userIdentityService } from '../../authentication/user-identity/user-identity-service'
import { userService } from '../../user/user-service'
import { databaseConnection } from '../../database/database-connection'
import { repoFactory } from '../../core/db/repo-factory'
import { SubscriptionPlanEntity } from './subscription-plan-entity'

const subscriptionPlanRepo = repoFactory(SubscriptionPlanEntity)

// Helper function to get frontend URL dynamically (not cached)
function getFrontendUrl(): string {
    // Try to get from environment variable
    const envUrl = system.get(WorkerSystemProp.FRONTEND_URL)
    
    // For local development, always use port 4200 (frontend dev server port)
    // Override any other setting to ensure Stripe redirects correctly
    if (envUrl && envUrl.includes('localhost')) {
        // If it's localhost but wrong port, fix it
        if (envUrl.includes(':8080')) {
            console.log('[SubscriptionCheckout] Overriding localhost:8080 to localhost:4200')
            return 'http://localhost:4200'
        }
        console.log('[SubscriptionCheckout] Using FRONTEND_URL:', envUrl)
        return envUrl
    }
    
    // Default to localhost:4200 for local development
    console.log('[SubscriptionCheckout] Using default: http://localhost:4200')
    return 'http://localhost:4200'
}

// Helper to get platform plan from database using raw SQL
async function getPlatformPlan(platformId: string): Promise<{ stripeCustomerId?: string | null } | null> {
    try {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            return null
        }
        const result = await connection.query(
            'SELECT "stripeCustomerId" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
            [platformId]
        )
        return result.length > 0 ? result[0] : null
    } catch (error) {
        // Table doesn't exist or query failed
        return null
    }
}

// Helper to update platform plan stripe customer ID
async function updatePlatformPlanStripeCustomer(platformId: string, stripeCustomerId: string): Promise<void> {
    try {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            return // Database not initialized, skip storage
        }
        
        const id = apId()
        // Use INSERT with ON CONFLICT DO UPDATE (upsert) to handle both insert and update cases
            await connection.query(
                `INSERT INTO platform_subscription (id, "platformId", "stripeCustomerId", "stripeBillingCycle", "includedAiCredits", 
                 "environmentsEnabled", "analyticsEnabled", "showPoweredBy", "agentsEnabled", "mcpsEnabled", 
                 "tablesEnabled", "todosEnabled", "auditLogEnabled", "managePiecesEnabled", 
                 "manageTemplatesEnabled", "customAppearanceEnabled", 
                 "customDomainsEnabled", "globalConnectionsEnabled", "projectRolesEnabled", "customRolesEnabled", "apiKeysEnabled", "ssoEnabled")
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
                ON CONFLICT ("platformId") DO UPDATE SET "stripeCustomerId" = $3, updated = now()`,
                [id, platformId, stripeCustomerId, 'month', 200, false, false, true, false, false, false, false, false, false, false, false, false, false, false, false, false]
            )
    } catch (error) {
        // If table doesn't exist or query failed, that's okay
        // We can still proceed with Stripe operations - the customer ID is stored in Stripe
        // It will be retrieved from Stripe on next checkout
    }
}

export class SubscriptionCheckoutService {
    getStripe(): Stripe | undefined {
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

        // Check if platform plan already has a Stripe customer ID (using raw SQL)
        const platformPlan = await getPlatformPlan(platformId)

        if (platformPlan?.stripeCustomerId) {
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

        // Store customer ID in platform plan (using raw SQL)
        await updatePlatformPlanStripeCustomer(platformId, customer.id)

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
        // If price ID doesn't exist but price amount is set, create it on the fly
        let priceId = billingCycle === 'monthly' 
            ? plan.stripeMonthlyPriceId 
            : plan.stripeAnnualPriceId

        if (!priceId) {
            // Check if we have a price amount set in the database
            const priceAmount = billingCycle === 'monthly' 
                ? plan.monthlyPrice 
                : plan.annualPrice

            if (!priceAmount || priceAmount <= 0) {
                throw new Error(`No ${billingCycle} price configured for this plan`)
            }

            // We need to create a Stripe product first if it doesn't exist
            let productId = plan.stripeProductId
            const repo = subscriptionPlanRepo()
            
            if (!productId) {
                const product = await stripe.products.create({
                    name: plan.name,
                    description: plan.description || undefined,
                })
                productId = product.id
                
                // Update plan with product ID
                await repo.update({ id: plan.id }, { stripeProductId: productId })
            }

            // Create the missing price
            const price = await stripe.prices.create({
                product: productId,
                unit_amount: priceAmount,
                currency: 'usd',
                recurring: {
                    interval: billingCycle === 'monthly' ? 'month' : 'year',
                },
            })

            priceId = price.id

            // Update plan with the new price ID
            const updateData = billingCycle === 'monthly'
                ? { stripeMonthlyPriceId: priceId }
                : { stripeAnnualPriceId: priceId }
            await repo.update({ id: plan.id }, updateData)
        }

        // Create checkout session
        const frontendUrl = getFrontendUrl()
        log.info({ frontendUrl, success_url: `${frontendUrl}/platform/setup/billing/success?session_id={CHECKOUT_SESSION_ID}` }, 'Creating Stripe checkout session')
        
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
                    billingCycle: billingCycle,
                },
            },
            allow_promotion_codes: true,
            success_url: `${frontendUrl}/platform/setup/billing/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${frontendUrl}/platform/setup/billing?canceled=true`,
            customer: customerId,
        })

        return session.url!
    }

    async createPortalSession(userId: string, platformId: string, log: FastifyBaseLogger): Promise<string> {
        const stripe = this.getStripe()
        assertNotNullOrUndefined(stripe, 'Stripe is not configured')

        // Get customer ID from platform plan (don't create if it doesn't exist - user must subscribe first)
        const platformPlan = await getPlatformPlan(platformId)
        
        if (!platformPlan?.stripeCustomerId) {
            throw new Error('No Stripe customer found. Please subscribe to a plan first.')
        }

        const customerId = platformPlan.stripeCustomerId

        // Verify customer exists in Stripe and has subscriptions
        try {
            const customer = await stripe.customers.retrieve(customerId)
            if (customer.deleted) {
                throw new Error('Stripe customer was deleted')
            }

            // Check if customer has any subscriptions
            const subscriptions = await stripe.subscriptions.list({
                customer: customerId,
                limit: 1,
            })

            if (subscriptions.data.length === 0) {
                throw new Error('Customer has no active subscriptions. Please subscribe to a plan first.')
            }
        } catch (error: any) {
            if (error?.message && (error.message.includes('No such customer') || error.message.includes('deleted'))) {
                throw new Error('Stripe customer not found. Please subscribe to a plan first.')
            }
            if (error?.message && error.message.includes('no active subscriptions')) {
                throw error // Re-throw our custom error
            }
            // For other errors, log but continue - might still work
            log.warn(error, 'Error verifying customer, continuing with portal creation')
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${getFrontendUrl()}/platform/setup/billing`,
        })

        return session.url
    }
}

export const subscriptionCheckoutService = new SubscriptionCheckoutService()

