import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { apId } from '@activepieces/shared'
import { subscriptionCheckoutService } from './subscription-checkout-service'
import { subscriptionPlanService } from './subscription-plan-service'
import { subscriptionWebhookService } from './subscription-webhook-service'
import { databaseConnection } from '../../database/database-connection'
import { repoFactory } from '../../core/db/repo-factory'
import { SubscriptionPlanEntity } from './subscription-plan-entity'

const subscriptionPlanRepo = repoFactory(SubscriptionPlanEntity)

const CreateCheckoutSessionRequestSchema = Type.Object({
    subscriptionPlanId: Type.String(),
    billingCycle: Type.Union([Type.Literal('monthly'), Type.Literal('annual')]),
})

export const subscriptionBillingController: FastifyPluginAsyncTypebox = async (app) => {
    // Get available subscription plans (public endpoint)
    app.get('/subscription-plans', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Array(Type.Object({
                    id: Type.String(),
                    name: Type.String(),
                    description: Type.Optional(Type.String()),
                    monthlyPrice: Type.Number(),
                    annualPrice: Type.Number(),
                    features: Type.Any(),
                    trialDays: Type.Optional(Type.Number()),
                })),
            },
        },
    }, async (request, reply) => {
        const plans = await subscriptionPlanService.getActive()
        return reply.status(StatusCodes.OK).send(plans.map(plan => ({
            id: plan.id,
            name: plan.name,
            description: plan.description,
            monthlyPrice: plan.monthlyPrice,
            annualPrice: plan.annualPrice,
            features: plan.features,
            trialDays: plan.trialDays,
        })))
    })

    // Create checkout session
    app.post('/subscription-plans/checkout', {
        schema: {
            body: CreateCheckoutSessionRequestSchema,
            response: {
                [StatusCodes.OK]: Type.Object({
                    url: Type.String(),
                }),
                [StatusCodes.BAD_REQUEST]: Type.Object({
                    error: Type.String(),
                }),
                [StatusCodes.INTERNAL_SERVER_ERROR]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const userId = request.principal.id
            const platformId = request.principal.platform.id

            const checkoutUrl = await subscriptionCheckoutService.createCheckoutSession(
                userId,
                platformId,
                request.body.subscriptionPlanId,
                request.body.billingCycle,
                request.log,
            )

            return reply.status(StatusCodes.OK).send({ url: checkoutUrl })
        } catch (error: any) {
            request.log.error(error, 'Error creating checkout session')
            
            // Return appropriate error based on error message
            const errorMessage = error?.message || 'Unknown error'
            
            if (errorMessage.includes('Stripe is not configured') || errorMessage.includes('is null or undefined')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Stripe is not configured. Please set the AP_STRIPE_SECRET_KEY environment variable.',
                })
            }
            
            if (errorMessage.includes('not found') || errorMessage.includes('inactive')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: errorMessage || 'Subscription plan not available',
                })
            }
            
            if (errorMessage.includes('price configured') || errorMessage.includes('No ') && errorMessage.includes('price')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: errorMessage || 'Pricing not configured for this plan. Please ensure the subscription plan has Stripe price IDs set.',
                })
            }
            
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: errorMessage || 'Failed to create checkout session',
            })
        }
    })

    // Create customer portal session
    app.post('/subscription-plans/portal', {
        schema: {
            body: Type.Object({}), // Empty body
            response: {
                [StatusCodes.OK]: Type.Object({
                    url: Type.String(),
                }),
                [StatusCodes.BAD_REQUEST]: Type.Object({
                    error: Type.String(),
                }),
                [StatusCodes.INTERNAL_SERVER_ERROR]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const userId = request.principal.id
            const platformId = request.principal.platform.id

            const portalUrl = await subscriptionCheckoutService.createPortalSession(
                userId,
                platformId,
                request.log,
            )

            return reply.status(StatusCodes.OK).send({ url: portalUrl })
        } catch (error: any) {
            request.log.error(error, 'Error creating portal session')
            
            const errorMessage = error?.message || 'Unknown error'
            
            if (errorMessage.includes('Stripe is not configured') || errorMessage.includes('is null or undefined')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Stripe is not configured. Please set the AP_STRIPE_SECRET_KEY environment variable.',
                })
            }
            
            if (errorMessage.includes('customer') || errorMessage.includes('Customer')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'No Stripe customer found. Please subscribe to a plan first.',
                })
            }
            
            if (errorMessage.includes('No configuration provided') || errorMessage.includes('billing/portal')) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Stripe Customer Portal is not configured. Please configure your billing portal settings in the Stripe Dashboard at https://dashboard.stripe.com/test/settings/billing/portal (for test mode) or https://dashboard.stripe.com/settings/billing/portal (for live mode).',
                })
            }
            
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: errorMessage || 'Failed to create portal session',
            })
        }
    })

    // Manual sync endpoint to fetch subscription from Stripe and update platform plan
    app.post('/subscription-plans/sync', {
        schema: {
            body: Type.Object({}), // Empty object body
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                    message: Type.String(),
                }),
                [StatusCodes.BAD_REQUEST]: Type.Object({
                    error: Type.String(),
                }),
                [StatusCodes.INTERNAL_SERVER_ERROR]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const userId = request.principal.id
            const platformId = request.principal.platform.id

            const stripe = subscriptionCheckoutService.getStripe()
            if (!stripe) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Stripe is not configured',
                })
            }

            // Get customer ID from platform plan
            const connection = databaseConnection()
            if (!connection.isInitialized) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Database not initialized',
                })
            }

            const platformPlan = await connection.query(
                'SELECT "stripeCustomerId" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
                [platformId]
            )

            const customerId = platformPlan.length > 0 ? platformPlan[0].stripeCustomerId : null
            if (!customerId) {
                return reply.status(StatusCodes.OK).send({
                    success: false,
                    message: 'No Stripe customer found. This is normal if you haven\'t subscribed to a plan yet. Use the "Upgrade Plan" button to subscribe.',
                })
            }

            // Fetch active subscriptions from Stripe
            const subscriptions = await stripe.subscriptions.list({
                customer: customerId as string,
                status: 'all',
                limit: 10,
            })

            if (subscriptions.data.length === 0) {
                return reply.status(StatusCodes.OK).send({
                    success: true,
                    message: 'No subscriptions found',
                })
            }

            // Process the most recent active or trialing subscription
            const activeSubscription = subscriptions.data.find(
                sub => sub.status === 'active' || sub.status === 'trialing'
            ) || subscriptions.data[0]

            if (!activeSubscription) {
                return reply.status(StatusCodes.OK).send({
                    success: true,
                    message: 'No subscriptions found',
                })
            }

            // If subscription doesn't have subscriptionPlanId in metadata, try to find it by price ID
            if (!activeSubscription.metadata.subscriptionPlanId) {
                const priceId = activeSubscription.items.data[0]?.price?.id
                if (priceId) {
                    try {
                        // Find subscription plan by matching price ID
                        const repo = subscriptionPlanRepo()
                        const plans = await repo.find({})
                        const matchingPlan = plans.find(p => 
                            p.stripeMonthlyPriceId === priceId || p.stripeAnnualPriceId === priceId
                        )
                        
                        if (matchingPlan) {
                            // Add metadata to subscription object for webhook handler
                            activeSubscription.metadata = activeSubscription.metadata || {}
                            activeSubscription.metadata.subscriptionPlanId = matchingPlan.id
                            activeSubscription.metadata.platformId = platformId
                            activeSubscription.metadata.userId = userId
                        } else {
                            request.log.warn({ priceId }, 'No matching subscription plan found for price ID')
                            return reply.status(StatusCodes.OK).send({
                                success: false,
                                message: 'No matching subscription plan found. Please ensure the plan exists in the system.',
                            })
                        }
                    } catch (error) {
                        request.log.error(error, 'Error finding subscription plan')
                        return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                            error: 'Failed to find subscription plan',
                        })
                    }
                } else {
                    return reply.status(StatusCodes.OK).send({
                        success: false,
                        message: 'Subscription does not have a valid price ID',
                    })
                }
            }

            // Ensure platformId and userId are in metadata
            if (!activeSubscription.metadata.platformId) {
                activeSubscription.metadata = activeSubscription.metadata || {}
                activeSubscription.metadata.platformId = platformId
            }
            if (!activeSubscription.metadata.userId) {
                activeSubscription.metadata = activeSubscription.metadata || {}
                activeSubscription.metadata.userId = userId
            }

            // Update platform plan via webhook handler
            if (activeSubscription.status === 'active' || activeSubscription.status === 'trialing') {
                try {
                    await subscriptionWebhookService.handleSubscriptionUpdated(activeSubscription, request.log)
                    return reply.status(StatusCodes.OK).send({
                        success: true,
                        message: 'Subscription synced successfully',
                    })
                } catch (error: any) {
                    request.log.error(error, 'Error updating subscription via webhook handler')
                    return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                        error: error?.message || 'Failed to sync subscription',
                    })
                }
            }

            return reply.status(StatusCodes.OK).send({
                success: true,
                message: 'No active subscription found',
            })
        } catch (error: any) {
            request.log.error(error, 'Error syncing subscription')
            return reply.status(StatusCodes.BAD_REQUEST).send({
                error: error?.message || 'Failed to sync subscription',
            })
        }
    })

    // Sync subscription from checkout session (called after successful checkout)
    app.post('/subscription-plans/sync-checkout', {
        schema: {
            body: Type.Object({
                sessionId: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                    message: Type.String(),
                }),
                [StatusCodes.BAD_REQUEST]: Type.Object({
                    error: Type.String(),
                }),
                [StatusCodes.INTERNAL_SERVER_ERROR]: Type.Object({
                    error: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        try {
            const userId = request.principal.id
            const platformId = request.principal.platform.id
            const { sessionId } = request.body

            const stripe = subscriptionCheckoutService.getStripe()
            if (!stripe) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'Stripe is not configured',
                })
            }

            // Retrieve the checkout session
            const session = await stripe.checkout.sessions.retrieve(sessionId, {
                expand: ['subscription'],
            })

            if (!session.subscription) {
                return reply.status(StatusCodes.BAD_REQUEST).send({
                    error: 'No subscription found in checkout session',
                })
            }

            // Get the subscription
            const subscription = typeof session.subscription === 'string'
                ? await stripe.subscriptions.retrieve(session.subscription, {
                    expand: ['default_payment_method'],
                })
                : session.subscription

            // Ensure metadata is set
            if (!subscription.metadata.platformId) {
                subscription.metadata = subscription.metadata || {}
                subscription.metadata.platformId = platformId
            }
            if (!subscription.metadata.userId) {
                subscription.metadata.userId = userId
            }

            // If subscription doesn't have subscriptionPlanId, try to find it by price ID
            if (!subscription.metadata.subscriptionPlanId) {
                const priceId = subscription.items.data[0]?.price?.id
                if (priceId) {
                    const repo = subscriptionPlanRepo()
                    const plans = await repo.find({})
                    const matchingPlan = plans.find(p => 
                        p.stripeMonthlyPriceId === priceId || p.stripeAnnualPriceId === priceId
                    )
                    
                    if (matchingPlan) {
                        subscription.metadata.subscriptionPlanId = matchingPlan.id
                    }
                }
            }

            // Update platform plan with customer ID if not already set
            const connection = databaseConnection()
            if (connection.isInitialized) {
                const platformPlan = await connection.query(
                    'SELECT "stripeCustomerId" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
                    [platformId]
                )

                if (platformPlan.length === 0 || !platformPlan[0].stripeCustomerId) {
                    const customerId = typeof subscription.customer === 'string' 
                        ? subscription.customer 
                        : subscription.customer.id
                    
                    await connection.query(
                        `INSERT INTO platform_subscription (id, "platformId", "stripeCustomerId", updated)
                         VALUES ($1, $2, $3, now())
                         ON CONFLICT ("platformId") DO UPDATE SET "stripeCustomerId" = $3, updated = now()`,
                        [apId(), platformId, customerId]
                    )
                }
            }

            // Handle subscription via webhook service
            if (subscription.status === 'active' || subscription.status === 'trialing') {
                await subscriptionWebhookService.handleSubscriptionUpdated(subscription, request.log)
                return reply.status(StatusCodes.OK).send({
                    success: true,
                    message: 'Subscription synced successfully',
                })
            }

            return reply.status(StatusCodes.OK).send({
                success: false,
                message: `Subscription status is ${subscription.status}. Waiting for activation.`,
            })
        } catch (error: any) {
            request.log.error(error, 'Error syncing checkout session')
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: error?.message || 'Failed to sync checkout session',
            })
        }
    })
}

