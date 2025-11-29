import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customGlobalConnectionController } from './custom-global-connection-controller'

export const customGlobalConnectionModule: FastifyPluginAsyncTypebox = async (app) => {
    // Register with both prefixes for compatibility
    // /v1/custom-global-connections (original)
    await app.register(customGlobalConnectionController, { prefix: '/v1/custom-global-connections' })
    // /v1/global-connections (alias for frontend compatibility)
    await app.register(customGlobalConnectionController, { prefix: '/v1/global-connections' })
}

