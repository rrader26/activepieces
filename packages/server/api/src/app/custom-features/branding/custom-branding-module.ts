import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customBrandingController } from './custom-branding-controller'

export const customBrandingModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customBrandingController, { prefix: '/v1/custom-branding' })
}
