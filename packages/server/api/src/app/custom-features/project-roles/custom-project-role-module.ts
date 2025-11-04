import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customProjectRoleController } from './custom-project-role-controller'

export const customProjectRoleModule: FastifyPluginAsyncTypebox = async (app) => {
    // Register at the same endpoint the frontend expects
    await app.register(customProjectRoleController, { prefix: '/v1/project-roles' })
}

