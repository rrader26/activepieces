import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customGlobalConnectionController } from './custom-global-connection-controller'

export const customGlobalConnectionModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customGlobalConnectionController, { prefix: '/v1/custom-global-connections' })
}

