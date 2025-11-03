import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customFlowTemplateController } from './custom-flow-template-controller'

export const customFlowTemplateModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customFlowTemplateController, { prefix: '/v1/custom-flow-templates' })
}

