import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customAnalyticsController } from './custom-analytics-controller'

export const customAnalyticsModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customAnalyticsController, { prefix: '/v1/custom-analytics' })
}

