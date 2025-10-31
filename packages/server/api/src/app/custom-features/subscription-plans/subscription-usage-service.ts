import { FastifyBaseLogger } from 'fastify'
import { IsNull, In } from 'typeorm'
import { flowRepo } from '../../flows/flow/flow.repo'
import { projectService } from '../../project/project-service'
import { tableRepo } from '../../tables/table/table.service'
import { userRepo } from '../../user/user-service'
import { agentRepo } from '../../agents/agents-service'
import { mcpRepo } from '../../mcp/mcp-service'

export interface SubscriptionUsage {
    tasks: number
    aiCredits: number
    activeFlows: number
    mcps: number
    projects: number
    seats: number
    tables: number
    agents: number
}

export const subscriptionUsageService = (log: FastifyBaseLogger) => ({
    async getAllPlatformUsage(platformId: string): Promise<SubscriptionUsage> {
        try {
            // Get project IDs for the platform
            const projectIds = await projectService.getProjectIdsByPlatform(platformId)

            // Get active flows count
            const activeFlows = projectIds.length > 0
                ? await flowRepo().count({
                      where: projectIds.length === 1 
                          ? { projectId: projectIds[0], status: 'PUBLISHED' }
                          : { projectId: In(projectIds), status: 'PUBLISHED' },
                  })
                : 0

            // Get projects count
            const projects = projectIds.length

            // Get active users count
            const seats = await userRepo().count({
                where: {
                    platformId,
                    status: 'ACTIVE',
                },
            })

            // Get tables count
            const tables = projectIds.length > 0
                ? await tableRepo().count({
                      where: projectIds.length === 1
                          ? { projectId: projectIds[0] }
                          : { projectId: In(projectIds) },
                  })
                : 0

            // Get agents count
            const agents = await agentRepo().count({
                where: {
                    platformId,
                    deleted: IsNull(),
                },
            })

            // Get MCPs count
            const mcps = await mcpRepo().count({
                where: {
                    platformId,
                    deleted: IsNull(),
                },
            })

            // Tasks and AI credits usage - simplified for now (could be enhanced with Redis if available)
            // For now, return 0 as we'd need Redis/usage tracking that's in EE
            const tasks = 0
            const aiCredits = 0

            return {
                tasks,
                aiCredits,
                activeFlows,
                mcps,
                projects,
                seats,
                tables,
                agents,
            }
        } catch (error) {
            log.error(error, 'Error getting platform usage')
            // Return defaults on error
            return {
                tasks: 0,
                aiCredits: 0,
                activeFlows: 0,
                mcps: 0,
                projects: 0,
                seats: 0,
                tables: 0,
                agents: 0,
            }
        }
    },
})

