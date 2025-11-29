/**
 * Example: Flow Analytics Plugin
 * 
 * This demonstrates how a plugin can extend existing Activepieces features
 * by adding analytics endpoints that use existing services.
 */

import { FlowStatus } from '@activepieces/shared'
import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from '../activepieces-plugin'
import { flowService } from '../../flows/flow/flow.service'

export class FlowAnalyticsPlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flow-analytics',
        version: '1.0.0',
        description: 'Add analytics and statistics for flows',
    }

    async load(): Promise<void> {
        // Add analytics endpoint that uses existing flowService
        this.app.get('/v1/plugins/flow-analytics/stats', async (request, reply) => {
            try {
                // Use existing flowService to get flows
                const flows = await flowService(request.log).list({
                    projectId: request.principal.projectId,
                    cursorRequest: null,
                    limit: 1000, // Get all flows for stats
                    folderId: undefined,
                    status: undefined,
                    name: undefined,
                })

                // Calculate analytics
                const totalFlows = flows.data.length
                const enabledFlows = flows.data.filter(f => f.status === FlowStatus.ENABLED).length
                const disabledFlows = flows.data.filter(f => f.status === FlowStatus.DISABLED).length

                // Group by folder (if folders exist)
                const flowsByFolder = flows.data.reduce((acc, flow) => {
                    const folder = flow.folderId || 'uncategorized'
                    acc[folder] = (acc[folder] || 0) + 1
                    return acc
                }, {} as Record<string, number>)

                return {
                    total: totalFlows,
                    enabled: enabledFlows,
                    disabled: disabledFlows,
                    byFolder: flowsByFolder,
                    timestamp: new Date().toISOString(),
                }
            } catch (error) {
                this.logger.error({ error }, 'Failed to get flow analytics')
                return reply.code(500).send({ error: 'Failed to get analytics' })
            }
        })

        // Add endpoint to get flow performance metrics
        this.app.get('/v1/plugins/flow-analytics/performance', async (request, reply) => {
            // This would integrate with flow run data
            // For now, return placeholder
            return {
                averageExecutionTime: 0,
                totalRuns: 0,
                successRate: 0,
                message: 'Performance metrics will be available when flow run integration is added',
            }
        })

        this.logger.info('FlowAnalyticsPlugin loaded - analytics endpoints available')
    }
}

