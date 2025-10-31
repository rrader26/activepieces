import {
    FastifyPluginAsyncTypebox,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import Stripe from 'stripe'
import { AppSystemProp } from '@activepieces/server-shared'
import { ALL_PRINCIPAL_TYPES } from '@activepieces/shared'
import { system } from '../../helper/system/system'
import { subscriptionWebhookService } from './subscription-webhook-service'

export const subscriptionWebhookController: FastifyPluginAsyncTypebox = async (app) => {
    app.post('/subscription-plans/webhook', {
        config: {
            allowedPrincipals: ALL_PRINCIPAL_TYPES,
            rawBody: true,
        },
    }, async (request, reply) => {
        const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
        const webhookSecret = system.get(AppSystemProp.STRIPE_WEBHOOK_SECRET)

        if (!stripeSecret || !webhookSecret) {
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: 'Stripe is not configured',
            })
        }

        const stripe = new Stripe(stripeSecret, {
            apiVersion: '2025-05-28.basil',
        })

        const signature = request.headers['stripe-signature'] as string
        if (!signature) {
            return reply.status(StatusCodes.BAD_REQUEST).send({
                error: 'Missing stripe-signature header',
            })
        }

        let event: Stripe.Event

        try {
            // Get raw body - it might be a string or Buffer depending on how FastifyRawBody is configured
            const rawBody = typeof request.rawBody === 'string' 
                ? Buffer.from(request.rawBody) 
                : (request.rawBody as Buffer)

            event = stripe.webhooks.constructEvent(
                rawBody,
                signature,
                webhookSecret,
            )
        } catch (err) {
            request.log.error(err, 'Webhook signature verification failed')
            return reply.status(StatusCodes.BAD_REQUEST).send({
                error: 'Webhook signature verification failed',
            })
        }

        try {
            switch (event.type) {
                case 'customer.subscription.created': {
                    const subscription = event.data.object as Stripe.Subscription
                    await subscriptionWebhookService.handleSubscriptionCreated(subscription, request.log)
                    break
                }
                case 'customer.subscription.updated': {
                    const subscription = event.data.object as Stripe.Subscription
                    await subscriptionWebhookService.handleSubscriptionUpdated(subscription, request.log)
                    break
                }
                case 'customer.subscription.deleted': {
                    const subscription = event.data.object as Stripe.Subscription
                    await subscriptionWebhookService.handleSubscriptionDeleted(subscription, request.log)
                    break
                }
                default:
                    request.log.info(`Unhandled webhook event type: ${event.type}`)
            }

            return reply.status(StatusCodes.OK).send({ received: true })
        } catch (error) {
            request.log.error(error, 'Error handling webhook')
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: 'Error processing webhook',
            })
        }
    })
}

