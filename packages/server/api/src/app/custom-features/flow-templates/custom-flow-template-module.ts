import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customFlowTemplateController } from './custom-flow-template-controller'
import { templateCategoryController } from './template-category-controller'

export const customFlowTemplateModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customFlowTemplateController, { prefix: '/v1/custom-flow-templates' })
    await app.register(templateCategoryController, { prefix: '/v1/custom-flow-templates' })
}

