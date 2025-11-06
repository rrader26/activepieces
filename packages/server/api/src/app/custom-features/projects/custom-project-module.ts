import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customProjectController } from './custom-project-controller'
import { customProjectListController } from './custom-project-list-controller'

export const customProjectModule: FastifyPluginAsyncTypebox = async (app) => {
    // Register custom project routes at the same endpoints the frontend expects
    // This replaces the core projectModule routes for COMMUNITY edition
    
    // Register list endpoints at /v1/users/projects (what frontend expects for listing)
    await app.register(customProjectListController, { prefix: '/v1/users/projects' })
    
    // Register create/update/delete endpoints at /v1/projects (what frontend expects for mutations)
    await app.register(customProjectController, { prefix: '/v1/projects' })
}

