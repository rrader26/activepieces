import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customApiKeyController } from './custom-api-key-controller'

export const customApiKeyModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customApiKeyController, { prefix: '/v1/custom-api-keys' })
}
