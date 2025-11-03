import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customAuditLogController } from './custom-audit-log-controller'

export const customAuditLogModule: FastifyPluginAsyncTypebox = async (app) => {
    // Register at the same endpoint the frontend expects
    await app.register(customAuditLogController, { prefix: '/v1/audit-events' })
}
