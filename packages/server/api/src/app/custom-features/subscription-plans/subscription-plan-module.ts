import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { subscriptionPlanController } from './subscription-plan-controller'
import { subscriptionBillingController } from './subscription-billing-controller'
import { subscriptionWebhookController } from './subscription-webhook-controller'

export const subscriptionPlanModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(subscriptionPlanController, { prefix: '/v1' })
    await app.register(subscriptionBillingController, { prefix: '/v1' })
    await app.register(subscriptionWebhookController, { prefix: '/v1' })
}

