import { FastifyBaseLogger } from 'fastify'
import { IsNull, In, MoreThanOrEqual } from 'typeorm'
import { FlowStatus, UserStatus } from '@activepieces/shared'
import { flowRepo } from '../../flows/flow/flow.repo'
import { projectService } from '../../project/project-service'
import { tableRepo } from '../../tables/table/table.service'
import { userRepo } from '../../user/user-service'
// Agents are not available in COMMUNITY edition, so we'll use raw SQL queries instead
import { mcpRepo } from '../../mcp/mcp-service'
import { AIUsageEntity, AIUsageSchema } from '../../ai/ai-usage-entity'
import { repoFactory } from '../../core/db/repo-factory'
import { databaseConnection } from '../../database/database-connection'

const aiUsageRepo = repoFactory<AIUsageSchema>(AIUsageEntity)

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
                          ? { projectId: projectIds[0], status: FlowStatus.ENABLED }
                          : { projectId: In(projectIds), status: FlowStatus.ENABLED },
                  })
                : 0

            // Get projects count
            const projects = projectIds.length

            // Get active users count
            const seats = await userRepo().count({
                where: {
                    platformId,
                    status: UserStatus.ACTIVE,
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

            // Get agents count using raw SQL (agents table might not exist in COMMUNITY)
            let agents = 0
            if (projectIds.length > 0) {
                try {
                    const connection = databaseConnection()
                    if (connection.isInitialized) {
                        const tableExists = await connection.query(`
                            SELECT EXISTS (
                                SELECT FROM information_schema.tables 
                                WHERE table_schema = 'public' 
                                AND table_name = 'agent'
                            )
                        `)
                        if (tableExists[0]?.exists) {
                            const agentResult = await connection.query(
                                `SELECT COUNT(*) as count FROM agent WHERE "projectId" = ANY($1)`,
                                [projectIds]
                            )
                            agents = parseInt(agentResult[0]?.count || '0', 10)
                        }
                    }
                } catch (error) {
                    log.warn(error, 'Could not count agents (table may not exist)')
                    agents = 0
                }
            }

            // Get MCPs count using raw SQL (MCP entity doesn't have agentId in COMMUNITY)
            let mcps = 0
            if (projectIds.length > 0) {
                try {
                    const connection = databaseConnection()
                    if (connection.isInitialized) {
                        const mcpResult = await connection.query(
                            `SELECT COUNT(*) as count FROM mcp WHERE "projectId" = ANY($1)`,
                            [projectIds]
                        )
                        mcps = parseInt(mcpResult[0]?.count || '0', 10)
                    }
                } catch (error) {
                    log.warn(error, 'Could not count MCPs')
                    mcps = 0
                }
            }

            // Calculate tasks from flow runs (sum of tasks column)
            // Get billing period dates
            let startDate = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60) // Default to last 30 days
            let endDate = Math.floor(Date.now() / 1000)

            // Try to get billing period from platform subscription if subscription exists
            try {
                const connection = databaseConnection()
                if (connection.isInitialized) {
                    const platformSubscription = await connection.query(
                        'SELECT "stripeSubscriptionStartDate", "stripeSubscriptionEndDate" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
                        [platformId]
                    )
                    if (platformSubscription.length > 0 && platformSubscription[0].stripeSubscriptionStartDate) {
                        startDate = platformSubscription[0].stripeSubscriptionStartDate
                        endDate = platformSubscription[0].stripeSubscriptionEndDate || Math.floor(Date.now() / 1000)
                    }
                }
            } catch (error) {
                // If we can't get billing dates, use default (last 30 days)
                log.warn(error, 'Could not get billing dates, using default period')
            }

            // Calculate tasks: count flow runs (each flow run = 1 task) in the billing period
            let tasks = 0
            if (projectIds.length > 0) {
                try {
                    const connection = databaseConnection()
                    if (connection.isInitialized) {
                        const tasksResult = await connection.query(
                            `SELECT COUNT(*) as total
                             FROM flow_run
                             INNER JOIN project ON flow_run."projectId" = project.id
                             WHERE project."platformId" = $1
                             AND flow_run.created >= to_timestamp($2)
                             AND flow_run.created <= to_timestamp($3)`,
                            [platformId, startDate, endDate]
                        )
                        tasks = parseInt(tasksResult[0]?.total || '0', 10)
                    }
                } catch (error) {
                    log.error(error, 'Error calculating tasks usage')
                    tasks = 0
                }
            }

            // Calculate AI credits: sum of cost from ai_usage table (converted to credits)
            // ai_usage is linked to platform via projectId -> project.platformId
            let aiCredits = 0
            if (projectIds.length > 0) {
                try {
                    const connection = databaseConnection()
                    if (connection.isInitialized) {
                        const aiCreditsResult = await connection.query(
                            `SELECT COALESCE(SUM(ai_usage.cost::numeric), 0) as total
                             FROM ai_usage
                             INNER JOIN project ON ai_usage."projectId" = project.id
                             WHERE project."platformId" = $1
                             AND ai_usage.created >= to_timestamp($2)
                             AND ai_usage.created <= to_timestamp($3)`,
                            [platformId, startDate, endDate]
                        )
                        const aiCreditsCost = parseFloat(aiCreditsResult[0]?.total || '0')
                        aiCredits = Math.round(aiCreditsCost * 1000 * 1000) / 1000 // Convert cost to credits and round to 3 decimal places
                    }
                } catch (error) {
                    log.error(error, 'Error calculating AI credits usage')
                    aiCredits = 0
                }
            }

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

