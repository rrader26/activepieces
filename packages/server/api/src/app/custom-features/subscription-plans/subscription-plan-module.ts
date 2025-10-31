import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { subscriptionPlanController } from './subscription-plan-controller'

export const subscriptionPlanModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(subscriptionPlanController, { prefix: '/v1' })
}

