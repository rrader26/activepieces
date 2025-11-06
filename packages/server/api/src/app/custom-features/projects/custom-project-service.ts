import { FastifyBaseLogger } from 'fastify'
import { Equal, FindOptionsWhere, ILike, In, IsNull } from 'typeorm'
import {
    ActivepiecesError,
    ErrorCode,
    FlowStatus,
    Project,
    UserStatus,
} from '@activepieces/shared'
import { databaseConnection } from '../../database/database-connection'
import { flowRepo } from '../../flows/flow/flow.repo'
import { projectRepo, projectService } from '../../project/project-service'
import { userRepo } from '../../user/user-service'
import { buildPaginator } from '../../helper/pagination/build-paginator'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { ProjectEntity } from '../../project/project-entity'
import { Order } from '../../helper/pagination/paginator'

// Simplified ProjectWithLimits interface for our custom implementation
export interface CustomProjectWithLimits {
    id: string
    created: string
    updated: string
    ownerId: string
    displayName: string
    notifyStatus: string
    platformId: string
    externalId: string | null
    releasesEnabled: boolean
    metadata: Record<string, unknown> | null
    plan: {
        tasks: number | null
        aiCredits: number | null
        locked: boolean
    }
    usage: {
        tasks: number
        aiCredits: number
        nextLimitResetDate: number
    }
    analytics: {
        activeFlows: number
        totalFlows: number
        totalUsers: number
        activeUsers: number
    }
}

async function enrichProject(
    project: Project,
    log: FastifyBaseLogger,
): Promise<CustomProjectWithLimits> {
    // Get billing period dates (default to last 30 days)
    let startDate = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60)
    let endDate = Math.floor(Date.now() / 1000)

    // Try to get billing period from platform plan if subscription exists
    try {
        const connection = databaseConnection()
        if (connection.isInitialized) {
            const platformSubscription = await connection.query(
                'SELECT "stripeSubscriptionStartDate", "stripeSubscriptionEndDate" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
                [project.platformId]
            )
            if (platformSubscription.length > 0 && platformSubscription[0].stripeSubscriptionStartDate) {
                startDate = platformSubscription[0].stripeSubscriptionStartDate
                endDate = platformSubscription[0].stripeSubscriptionEndDate || Math.floor(Date.now() / 1000)
            }
        }
    } catch (error) {
        log.warn(error, 'Could not get billing dates, using default period')
    }

    // Calculate tasks usage: count flow runs (each flow run = 1 task)
    let tasks = 0
    try {
        const connection = databaseConnection()
        if (connection.isInitialized) {
            const tasksResult = await connection.query(
                `SELECT COUNT(*) as total
                 FROM flow_run
                 WHERE flow_run."projectId" = $1
                 AND flow_run.created >= to_timestamp($2)
                 AND flow_run.created <= to_timestamp($3)`,
                [project.id, startDate, endDate]
            )
            tasks = parseInt(tasksResult[0]?.total || '0', 10)
        }
    } catch (error) {
        log.error(error, 'Error calculating tasks usage')
        tasks = 0
    }

    // Calculate AI credits usage
    let aiCredits = 0
    try {
        const connection = databaseConnection()
        if (connection.isInitialized) {
            const aiCreditsResult = await connection.query(
                `SELECT COALESCE(SUM(ai_usage.cost::numeric), 0) as total
                 FROM ai_usage
                 WHERE ai_usage."projectId" = $1
                 AND ai_usage.created >= to_timestamp($2)
                 AND ai_usage.created <= to_timestamp($3)`,
                [project.id, startDate, endDate]
            )
            const aiCreditsCost = parseFloat(aiCreditsResult[0]?.total || '0')
            aiCredits = Math.round(aiCreditsCost * 1000 * 1000) / 1000 // Convert cost to credits
        }
    } catch (error) {
        log.error(error, 'Error calculating AI credits usage')
        aiCredits = 0
    }

    // Get analytics
    const totalFlows = await flowRepo().count({
        where: { projectId: project.id },
    })

    const activeFlows = await flowRepo().count({
        where: { projectId: project.id, status: FlowStatus.ENABLED },
    })

    // Count users in the project (via project_member table if it exists, otherwise count platform users)
    let totalUsers = 0
    let activeUsers = 0
    try {
        const connection = databaseConnection()
        if (connection.isInitialized) {
            // Check if project_member table exists
            const tableExists = await connection.query(
                `SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'project_member'
                )`
            )
            
            if (tableExists[0]?.exists) {
                // Count total project members
                const totalResult = await connection.query(
                    `SELECT COUNT(DISTINCT "userId") as count
                     FROM project_member
                     WHERE "projectId" = $1`,
                    [project.id]
                )
                totalUsers = parseInt(totalResult[0]?.count || '0', 10)

                // Count active project members
                const activeResult = await connection.query(
                    `SELECT COUNT(DISTINCT pm."userId") as count
                     FROM project_member pm
                     INNER JOIN "user" u ON pm."userId" = u.id
                     WHERE pm."projectId" = $1 AND u.status = $2`,
                    [project.id, UserStatus.ACTIVE]
                )
                activeUsers = parseInt(activeResult[0]?.count || '0', 10)
            } else {
                // Fallback: count platform users
                totalUsers = await userRepo().count({
                    where: { platformId: project.platformId },
                })
                activeUsers = await userRepo().count({
                    where: { platformId: project.platformId, status: UserStatus.ACTIVE },
                })
            }
        } else {
            // Database not initialized, use platform users as fallback
            totalUsers = await userRepo().count({
                where: { platformId: project.platformId },
            })
            activeUsers = await userRepo().count({
                where: { platformId: project.platformId, status: UserStatus.ACTIVE },
            })
        }
    } catch (error) {
        log.error(error, 'Error calculating user analytics')
        // Fallback to platform users
        totalUsers = await userRepo().count({
            where: { platformId: project.platformId },
        })
        activeUsers = await userRepo().count({
            where: { platformId: project.platformId, status: UserStatus.ACTIVE },
        })
    }

    // Get limits from platform_subscription (if exists)
    let aiCreditsLimit: number | null = null
    try {
        const connection = databaseConnection()
        if (connection.isInitialized) {
            const platformSubscription = await connection.query(
                'SELECT "includedAiCredits" FROM platform_subscription WHERE "platformId" = $1 LIMIT 1',
                [project.platformId]
            )
            if (platformSubscription.length > 0) {
                aiCreditsLimit = platformSubscription[0].includedAiCredits || null
            }
        }
    } catch (error) {
        log.warn(error, 'Could not get platform plan limits')
    }

    return {
        ...project,
        externalId: project.externalId ?? null, // Convert undefined to null
        metadata: project.metadata ?? null, // Convert undefined to null
        notifyStatus: (project as any).notifyStatus ?? 'NONE', // Default if not present
        plan: {
            tasks: null, // Tasks limit was removed - tasks are unlimited or handled at platform level
            aiCredits: aiCreditsLimit,
            locked: false, // We don't have project-level locking in COMMUNITY
        },
        usage: {
            tasks,
            aiCredits,
            nextLimitResetDate: endDate || Math.floor(Date.now() / 1000), // Ensure it's always a number
        },
        analytics: {
            activeFlows,
            totalFlows,
            totalUsers,
            activeUsers,
        },
    }
}

export const customProjectService = (log: FastifyBaseLogger) => ({
    async getAllForPlatform(params: {
        platformId: string
        externalId?: string
        cursorRequest: string | null
        limit: number
        displayName?: string
    }): Promise<{ data: CustomProjectWithLimits[], cursor: { beforeCursor: string | null, afterCursor: string | null } }> {
        const decodedCursor = paginationHelper.decodeCursor(params.cursorRequest ?? null)
        const paginator = buildPaginator({
            entity: ProjectEntity,
            query: {
                limit: params.limit,
                order: Order.ASC,
                orderBy: 'created',
                afterCursor: decodedCursor.nextCursor,
                beforeCursor: decodedCursor.previousCursor,
            },
        })

        const where: FindOptionsWhere<Project> = {
            platformId: params.platformId,
        }

        if (params.externalId) {
            where.externalId = Equal(params.externalId)
        }

        if (params.displayName) {
            where.displayName = ILike(`%${params.displayName}%`)
        }

        const queryBuilder = projectRepo()
            .createQueryBuilder('project')
            .where(where)

        const { data, cursor } = await paginator.paginate(queryBuilder)

        // Enrich each project with usage and analytics
        const enrichedProjects = await Promise.all(
            data.map((project) => enrichProject(project, log))
        )

        return {
            data: enrichedProjects,
            cursor: {
                beforeCursor: cursor.beforeCursor,
                afterCursor: cursor.afterCursor,
            },
        }
    },

    async getWithPlanAndUsageOrThrow(projectId: string): Promise<CustomProjectWithLimits> {
        const project = await projectService.getOneOrThrow(projectId)
        return enrichProject(project, log)
    },

    async update(params: {
        platformId: string
        projectId: string
        request: {
            displayName?: string
            externalId?: string | null
        }
    }): Promise<CustomProjectWithLimits> {
        await projectService.update(params.projectId, {
            displayName: params.request.displayName,
            externalId: params.request.externalId ?? undefined, // Convert null to undefined
        })
        return this.getWithPlanAndUsageOrThrow(params.projectId)
    },

    async softDelete(params: {
        id: string
        platformId: string
    }): Promise<void> {
        // Verify project belongs to platform before deleting
        const project = await projectService.getOneOrThrow(params.id)
        if (project.platformId !== params.platformId) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        // Check if project has enabled flows (basic check)
        const enabledFlows = await flowRepo().count({
            where: { projectId: params.id, status: FlowStatus.ENABLED },
        })

        if (enabledFlows > 0) {
            throw new ActivepiecesError({
                code: ErrorCode.VALIDATION,
                params: {
                    message: 'PROJECT_HAS_ENABLED_FLOWS',
                },
            })
        }

        // Soft delete using TypeORM
        const result = await projectRepo().softDelete({
            id: params.id,
            platformId: params.platformId,
        })

        if (result.affected !== 1) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: {
                    entityId: params.id,
                    entityType: 'project',
                },
            })
        }
    },
})

