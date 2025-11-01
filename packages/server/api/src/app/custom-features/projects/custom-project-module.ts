import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customProjectController } from './custom-project-controller'

export const customProjectModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customProjectController, { prefix: '/v1/custom-projects' })
}

