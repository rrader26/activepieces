import { FastifyBaseLogger } from 'fastify'
import { ActivepiecesError, ErrorCode, PlatformUsageMetric, isNil } from '@activepieces/shared'
import { databaseConnection } from '../../database/database-connection'
import { subscriptionUsageService } from './subscription-usage-service'
import { projectService } from '../../project/project-service'

// Platform plan data from database
interface PlatformPlanData {
    agentsLimit: number | null
    mcpLimit: number | null
    tablesLimit: number | null
    tasksLimit: number | null
    includedAiCredits: number | null
    aiCreditsOverageLimit: number | null
    activeFlowsLimit: number | null
    userSeatsLimit: number | null
    // Feature flags
    agentsEnabled: boolean | null
    mcpsEnabled: boolean | null
    tablesEnabled: boolean | null
    todosEnabled: boolean | null
    pagesEnabled: boolean | null
    collectionsEnabled: boolean | null
}

// Map metrics to limit keys and feature flags
// Note: AGENTS and TASKS are not in PlatformUsageMetric enum in COMMUNITY edition
const METRIC_TO_LIMIT_MAPPING: Partial<Record<PlatformUsageMetric, keyof PlatformPlanData | null>> = {
    [PlatformUsageMetric.MCPS]: 'mcpLimit',
    [PlatformUsageMetric.TABLES]: 'tablesLimit',
    [PlatformUsageMetric.AI_CREDITS]: 'includedAiCredits',
    [PlatformUsageMetric.ACTIVE_FLOWS]: 'activeFlowsLimit',
    [PlatformUsageMetric.USER_SEATS]: 'userSeatsLimit',
    [PlatformUsageMetric.PROJECTS]: null, // Projects are handled differently
}

const METRIC_TO_FEATURE_FLAG_MAPPING: Partial<Record<PlatformUsageMetric, keyof PlatformPlanData | null>> = {
    [PlatformUsageMetric.MCPS]: 'mcpsEnabled',
    [PlatformUsageMetric.TABLES]: 'tablesEnabled',
    [PlatformUsageMetric.AI_CREDITS]: null,
    [PlatformUsageMetric.ACTIVE_FLOWS]: null,
    [PlatformUsageMetric.USER_SEATS]: null,
    [PlatformUsageMetric.PROJECTS]: null,
}

const METRIC_TO_USAGE_MAPPING: Partial<Record<PlatformUsageMetric, keyof import('./subscription-usage-service').SubscriptionUsage>> = {
    [PlatformUsageMetric.MCPS]: 'mcps',
    [PlatformUsageMetric.TABLES]: 'tables',
    [PlatformUsageMetric.AI_CREDITS]: 'aiCredits',
    [PlatformUsageMetric.ACTIVE_FLOWS]: 'activeFlows',
    [PlatformUsageMetric.USER_SEATS]: 'seats',
    [PlatformUsageMetric.PROJECTS]: 'projects',
}

// Get platform plan from database
async function getPlatformPlan(platformId: string): Promise<PlatformPlanData | null> {
    try {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            return null
        }
        const result = await connection.query(
            `SELECT "agentsLimit", "mcpLimit", "tablesLimit", "includedAiCredits", 
             "aiCreditsOverageLimit", "activeFlowsLimit", "userSeatsLimit",
             "agentsEnabled", "mcpsEnabled", "tablesEnabled", "todosEnabled"
             FROM platform_subscription WHERE "platformId" = $1 LIMIT 1`,
            [platformId]
        )
        return result.length > 0 ? (result[0] as PlatformPlanData) : null
    } catch (error) {
        // Table doesn't exist or query failed - that's okay, return null
        return null
    }
}

export const SubscriptionLimitsHelper = {
    /**
     * Check if a feature is enabled and quota is available for the given metric.
     * Throws an error if the feature is disabled or quota is exceeded.
     */
    checkQuotaOrThrow: async (params: {
        platformId: string
        projectId?: string
        metric: PlatformUsageMetric
        log: FastifyBaseLogger
    }): Promise<void> => {
        const { platformId, metric, log } = params

        // Get platform plan from database
        const platformPlan = await getPlatformPlan(platformId)
        
        // If no platform plan exists, allow the operation (free tier - no restrictions)
        if (!platformPlan) {
            log.debug({ platformId, metric }, 'No platform plan found, allowing operation (free tier)')
            return
        }

        // Check feature flag first (for features that have them)
        const featureFlag = METRIC_TO_FEATURE_FLAG_MAPPING[metric]
        if (featureFlag) {
            const isFeatureEnabled = platformPlan[featureFlag]
            if (isFeatureEnabled === false) {
                throw new ActivepiecesError({
                    code: ErrorCode.QUOTA_EXCEEDED,
                    params: {
                        metric,
                    },
                })
            }
        }

        // Get current usage
        const usageService = subscriptionUsageService(log)
        const usage = await usageService.getAllPlatformUsage(platformId)

        // Get limit for this metric
        const limitKey = METRIC_TO_LIMIT_MAPPING[metric]
        if (!limitKey) {
            // No limit defined for this metric, allow it
            return
        }

        const limitValue = platformPlan[limitKey]
        const usageKey = METRIC_TO_USAGE_MAPPING[metric]
        
        // If no usage key mapping exists, skip quota check
        if (!usageKey) {
            return
        }
        
        const currentUsage = usage[usageKey]

        // If limit is null/undefined, it means unlimited - allow it
        if (isNil(limitValue)) {
            return
        }

        // Ensure limit is a number (not boolean)
        const limit = typeof limitValue === 'number' ? limitValue : null
        if (isNil(limit)) {
            return
        }

        // Check if usage exceeds limit
        if (currentUsage >= limit) {
            throw new ActivepiecesError({
                code: ErrorCode.QUOTA_EXCEEDED,
                params: {
                    metric,
                },
            })
        }
    },

    /**
     * Check if a feature is enabled (does not check quotas)
     */
    checkFeatureEnabledOrThrow: async (params: {
        platformId: string
        feature: 'agents' | 'mcps' | 'tables' | 'todos' | 'pages' | 'collections'
        log: FastifyBaseLogger
    }): Promise<void> => {
        const { platformId, feature, log } = params

        // Get platform plan from database
        const platformPlan = await getPlatformPlan(platformId)
        
        // If no platform plan exists, allow the operation (free tier - no restrictions)
        if (!platformPlan) {
            log.debug({ platformId, feature }, 'No platform plan found, allowing operation (free tier)')
            return
        }

        // Map feature to feature flag
        const featureFlagMap: Record<typeof feature, keyof PlatformPlanData> = {
            agents: 'agentsEnabled',
            mcps: 'mcpsEnabled',
            tables: 'tablesEnabled',
            todos: 'todosEnabled',
            pages: 'pagesEnabled',
            collections: 'collectionsEnabled',
        }

        const featureFlag = featureFlagMap[feature]
        const isFeatureEnabled = platformPlan[featureFlag]

        if (isFeatureEnabled === false) {
            // Map feature to metric for error reporting
            // Note: AGENTS is not in PlatformUsageMetric enum in COMMUNITY edition
            const featureToMetric: Partial<Record<typeof feature, PlatformUsageMetric>> = {
                mcps: PlatformUsageMetric.MCPS,
                tables: PlatformUsageMetric.TABLES,
                todos: PlatformUsageMetric.PROJECTS, // Use PROJECTS as fallback since todos doesn't have a metric
                pages: PlatformUsageMetric.PROJECTS, // Use PROJECTS as fallback
                collections: PlatformUsageMetric.PROJECTS, // Use PROJECTS as fallback
            }
            throw new ActivepiecesError({
                code: ErrorCode.QUOTA_EXCEEDED,
                params: {
                    metric: featureToMetric[feature] || PlatformUsageMetric.PROJECTS,
                },
            })
        }
    },

    /**
     * Check if AI credits limit is exceeded
     */
    checkAiCreditsLimitOrThrow: async (params: {
        platformId: string
        additionalCredits?: number
        log: FastifyBaseLogger
    }): Promise<void> => {
        const { platformId, additionalCredits = 0, log } = params

        // Get platform plan from database
        const platformPlan = await getPlatformPlan(platformId)
        
        // If no platform plan exists, allow the operation (free tier - no restrictions)
        if (!platformPlan) {
            log.debug({ platformId }, 'No platform plan found, allowing AI credits (free tier)')
            return
        }

        // Get current usage
        const usageService = subscriptionUsageService(log)
        const usage = await usageService.getAllPlatformUsage(platformId)

        const limit = platformPlan.includedAiCredits
        const overageLimit = platformPlan.aiCreditsOverageLimit

        // If limit is null/undefined, it means unlimited - allow it
        if (isNil(limit)) {
            return
        }

        // Check if usage (including additional credits) exceeds limit
        const totalUsage = usage.aiCredits + additionalCredits
        const totalLimit = limit + (overageLimit ?? 0)

        if (totalUsage > totalLimit) {
            throw new ActivepiecesError({
                code: ErrorCode.QUOTA_EXCEEDED,
                params: {
                    metric: PlatformUsageMetric.AI_CREDITS,
                },
            })
        }
    },

    /**
     * Check if tasks limit is exceeded
     */
    checkTasksLimitOrThrow: async (params: {
        platformId: string
        additionalTasks?: number
        log: FastifyBaseLogger
    }): Promise<void> => {
        const { platformId, additionalTasks = 0, log } = params

        // Get platform plan from database
        const platformPlan = await getPlatformPlan(platformId)
        
        // If no platform plan exists, allow the operation (free tier - no restrictions)
        if (!platformPlan) {
            log.debug({ platformId }, 'No platform plan found, allowing tasks (free tier)')
            return
        }

        // Get current usage
        const usageService = subscriptionUsageService(log)
        const usage = await usageService.getAllPlatformUsage(platformId)

        const limit = platformPlan.tasksLimit

        // If limit is null/undefined, it means unlimited - allow it
        if (isNil(limit)) {
            return
        }

        // Check if usage (including additional tasks) exceeds limit
        const totalUsage = usage.tasks + additionalTasks

        if (totalUsage >= limit) {
            // Use RESOURCE_LOCKED error since tasks isn't a PlatformUsageMetric in COMMUNITY edition
            throw new ActivepiecesError({
                code: ErrorCode.RESOURCE_LOCKED,
                params: {
                    message: `Tasks limit exceeded: ${totalUsage}/${limit}`,
                },
            })
        }
    },
}

