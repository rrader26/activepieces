import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { customAuditLogController } from './custom-audit-log-controller'

export const customAuditLogModule: FastifyPluginAsyncTypebox = async (app) => {
    await app.register(customAuditLogController, { prefix: '/v1/custom-audit-logs' })
}
