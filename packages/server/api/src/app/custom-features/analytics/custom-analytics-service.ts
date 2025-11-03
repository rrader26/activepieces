import { FastifyBaseLogger } from 'fastify'
import { In, MoreThanOrEqual } from 'typeorm'
import {
    AnalyticsPieceReportItem,
    AnalyticsProjectReportItem,
    apId,
    FlowStatus,
    isNil,
    PieceCategory,
    PlatformAnalyticsReport,
    PlatformId,
    UserStatus,
    flowPieceUtil,
} from '@activepieces/shared'
import dayjs from 'dayjs'
import { databaseConnection } from '../../database/database-connection'
import { flowRepo } from '../../flows/flow/flow.repo'
import { flowRunRepo } from '../../flows/flow-run/flow-run-service'
import { flowVersionService } from '../../flows/flow-version/flow-version.service'
import { pieceMetadataService } from '../../pieces/piece-metadata-service'
import { projectRepo, projectService } from '../../project/project-service'
import { userRepo } from '../../user/user-service'

interface PopulatedFlow {
    id: string
    projectId: string
    status: FlowStatus
    publishedVersionId: string | null
    version: {
        trigger: any
    }
}

async function listAllFlows(log: FastifyBaseLogger, platformId: PlatformId): Promise<PopulatedFlow[]> {
    // Get all project IDs for the platform
    const projectIds = await projectService.getProjectIdsByPlatform(platformId)
    
    if (projectIds.length === 0) {
        return []
    }

    // Get all flows for these projects
    const flows = await flowRepo().find({
        where: {
            projectId: In(projectIds),
        },
    })

    // Populate with version data
    const populatedFlows: PopulatedFlow[] = []
    for (const flow of flows) {
        if (!flow.publishedVersionId) {
            // Skip flows without published versions
            continue
        }

        try {
            const flowVersion = await flowVersionService(log).getOne(flow.publishedVersionId)
            if (!flowVersion) {
                continue
            }

            // Use the flow version directly - we don't need to remove connections for analytics
            // Just extract the trigger structure

            populatedFlows.push({
                id: flow.id,
                projectId: flow.projectId,
                status: flow.status,
                publishedVersionId: flow.publishedVersionId,
                version: {
                    trigger: flowVersion.trigger,
                },
            })
        } catch (error) {
            log.warn(error, `Failed to get flow version for flow ${flow.id}`)
            continue
        }
    }

    return populatedFlows
}

function countFlows(flows: PopulatedFlow[], status: FlowStatus | undefined): number {
    if (status) {
        return flows.filter(flow => flow.status === status).length
    }
    return flows.length
}

async function countProjects(platformId: PlatformId): Promise<number> {
    return projectRepo().countBy({
        platformId,
    })
}

async function analyzeUsers(platformId: PlatformId): Promise<{ totalUsers: number, activeUsers: number }> {
    const totalUsers = await userRepo().count({
        where: {
            platformId,
        },
    })

    // For active users, count users who have been active in the last 30 days
    // Since we don't have audit logs in COMMUNITY, we'll use a simpler approach:
    // Count users who have been updated (likely logged in) in the last 30 days
    const thirtyDaysAgo = dayjs().subtract(30, 'days').toISOString()
    
    let activeUsersCount = 0
    
    try {
        // Use TypeORM query to count users updated in last 30 days
        // Note: updated field is a string (ISO date) in the User schema
        activeUsersCount = await userRepo().count({
            where: {
                platformId,
                status: UserStatus.ACTIVE,
                updated: MoreThanOrEqual(thirtyDaysAgo),
            },
        })
    } catch (error) {
        // Fallback: count all active users
        activeUsersCount = await userRepo().count({
            where: {
                platformId,
                status: UserStatus.ACTIVE,
            },
        })
    }

    return {
        totalUsers,
        activeUsers: activeUsersCount,
    }
}

async function tasksReport(platformId: PlatformId): Promise<Array<{ day: string, totalTasks: number }>> {
    try {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            return []
        }

        const projectIds = await projectService.getProjectIdsByPlatform(platformId)
        if (projectIds.length === 0) {
            return []
        }

        // Query tasks grouped by day: count flow runs (each flow run = 1 task)
        const tasks = await connection.query(
            `SELECT 
                DATE(flow_run.created)::date as day, 
                COUNT(*) as total_tasks
             FROM flow_run
             INNER JOIN project ON flow_run."projectId" = project.id
             WHERE project."platformId" = $1
             GROUP BY DATE(flow_run.created)::date
             ORDER BY day`,
            [platformId]
        )

        return tasks.map(({ day, total_tasks }: { day: Date, total_tasks: string | number }) => ({
            day: day instanceof Date ? day.toISOString().split('T')[0] : String(day),
            totalTasks: typeof total_tasks === 'string' ? parseInt(total_tasks, 10) : total_tasks,
        }))
    } catch (error) {
        // Return empty array on error
        return []
    }
}

async function analyzePieces(log: FastifyBaseLogger, flows: PopulatedFlow[], platformId: PlatformId): Promise<{
    uniquePiecesUsed: number
    topPieces: AnalyticsPieceReportItem[]
}> {
    const pieces: Record<string, AnalyticsPieceReportItem> = {}

    for (const flow of flows) {
        try {
            const usedPieces = flowPieceUtil.getUsedPieces(flow.version.trigger)
            for (const pieceName of usedPieces) {
                if (!pieces[pieceName]) {
                    try {
                        const pieceMetadata = await pieceMetadataService(log).get({
                            name: pieceName,
                            version: undefined,
                            projectId: flow.projectId,
                            platformId,
                            entityManager: undefined,
                        })
                        if (!isNil(pieceMetadata)) {
                            pieces[pieceName] = {
                                name: pieceName,
                                displayName: pieceMetadata.displayName,
                                logoUrl: pieceMetadata.logoUrl,
                                usageCount: 0,
                            }
                        }
                    } catch (error) {
                        log.warn(error, `Failed to get piece metadata for ${pieceName}`)
                    }
                }
                if (!isNil(pieces[pieceName])) {
                    pieces[pieceName].usageCount += 1
                }
            }
        } catch (error) {
            log.warn(error, `Failed to extract pieces from flow ${flow.id}`)
        }
    }

    return {
        uniquePiecesUsed: Object.keys(pieces).length,
        topPieces: Object.entries(pieces)
            .sort((a, b) => b[1].usageCount - a[1].usageCount)
            .map(([_, value]) => value),
    }
}

async function numberOfFlowsWithAI(log: FastifyBaseLogger, flows: PopulatedFlow[], platformId: PlatformId): Promise<number> {
    let flowsWithAI = 0

    for (const flow of flows) {
        if (flow.status !== FlowStatus.ENABLED) {
            continue
        }

        try {
            const usedPieces = flowPieceUtil.getUsedPieces(flow.version.trigger)
            let hasAI = false

            for (const pieceName of usedPieces) {
                try {
                    const pieceMetadata = await pieceMetadataService(log).get({
                        name: pieceName,
                        version: undefined,
                        projectId: flow.projectId,
                        platformId,
                        entityManager: undefined,
                    })
                    if (pieceMetadata?.categories?.includes(PieceCategory.ARTIFICIAL_INTELLIGENCE)) {
                        hasAI = true
                        break
                    }
                } catch (error) {
                    // Continue checking other pieces
                    continue
                }
            }

            if (hasAI) {
                flowsWithAI++
            }
        } catch (error) {
            log.warn(error, `Failed to check AI pieces for flow ${flow.id}`)
        }
    }

    return flowsWithAI
}

async function analyzeProjects(flows: PopulatedFlow[]): Promise<{
    topProjects: AnalyticsProjectReportItem[]
    activeProjects: number
}> {
    const projectUsage: Record<string, AnalyticsProjectReportItem> = {}

    for (const flow of flows) {
        const projectId = flow.projectId
        if (!projectUsage[projectId]) {
            try {
                const project = await projectRepo().findOneBy({ id: projectId })
                if (project) {
                    projectUsage[projectId] = {
                        id: projectId,
                        activeFlows: 0,
                        totalFlows: 0,
                        displayName: project.displayName,
                    }
                }
            } catch (error) {
                // Skip if project not found
                continue
            }
        }

        if (projectUsage[projectId]) {
            projectUsage[projectId].totalFlows += 1
            if (flow.status === FlowStatus.ENABLED) {
                projectUsage[projectId].activeFlows += 1
            }
        }
    }

    return {
        topProjects: Object.values(projectUsage).map(({ id, activeFlows, totalFlows, displayName }) => ({
            id,
            activeFlows,
            displayName,
            totalFlows,
        })),
        activeProjects: Object.values(projectUsage).filter(project => project.activeFlows > 0).length,
    }
}

export interface CustomPlatformAnalyticsReport {
    id: string
    created: string
    updated: string
    platformId: string
    totalFlows: number
    activeFlows: number
    totalUsers: number
    activeUsers: number
    totalProjects: number
    activeProjects: number
    uniquePiecesUsed: number
    activeFlowsWithAI: number
    topProjects: AnalyticsProjectReportItem[]
    tasksUsage: Array<{ day: string; totalTasks: number }>
    topPieces: AnalyticsPieceReportItem[]
}

export const customAnalyticsService = (log: FastifyBaseLogger) => ({
    async generateReport(platformId: PlatformId): Promise<CustomPlatformAnalyticsReport> {
        const id = apId()
        
        // Get all flows for the platform
        const flows = await listAllFlows(log, platformId)
        
        // Calculate basic metrics
        const activeFlows = countFlows(flows, FlowStatus.ENABLED)
        const totalFlows = countFlows(flows, undefined)
        const totalProjects = await countProjects(platformId)
        const { totalUsers, activeUsers } = await analyzeUsers(platformId)
        
        // Calculate advanced metrics
        const tasksUsage = await tasksReport(platformId)
        const { uniquePiecesUsed, topPieces } = await analyzePieces(log, flows, platformId)
        const activeFlowsWithAI = await numberOfFlowsWithAI(log, flows, platformId)
        const { topProjects, activeProjects } = await analyzeProjects(flows)

        return {
            id,
            created: dayjs().toISOString(),
            updated: dayjs().toISOString(),
            totalUsers,
            activeUsers,
            activeFlows,
            totalFlows,
            totalProjects,
            uniquePiecesUsed,
            activeFlowsWithAI,
            topProjects,
            activeProjects,
            tasksUsage,
            topPieces,
            platformId,
        }
    },
})

