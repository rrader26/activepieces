import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customApiKeyController } from './custom-api-key-controller'

export const customApiKeyModule: FastifyPluginAsyncTypebox = async (app) => {
    // Register at the same endpoint the frontend expects
    await app.register(customApiKeyController, { prefix: '/v1/api-keys' })
}
