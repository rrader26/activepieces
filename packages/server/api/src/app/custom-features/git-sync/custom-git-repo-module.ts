import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customGitRepoController } from './custom-git-repo-controller'

export const customGitRepoModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customGitRepoController, { prefix: '/v1/git-repos' })
}
