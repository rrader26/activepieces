import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { platformService } from '../../platform/platform.service'
import { subscriptionUsageService } from './subscription-usage-service'
import { databaseConnection } from '../../database/database-connection'
import { AIUsageEntity, AIUsageSchema } from '../../ai/ai-usage-entity'
import { repoFactory } from '../../core/db/repo-factory'
import { buildPaginator } from '../../helper/pagination/build-paginator'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { Order } from '../../helper/pagination/paginator'
import { projectService } from '../../project/project-service'

const aiUsageRepo = repoFactory<AIUsageSchema>(AIUsageEntity)

// Define platform plan interface for type safety
interface PlatformPlanData {
    id: string
    platformId: string
    plan: string | null
    stripeSubscriptionStatus: string | null
    stripeSubscriptionId: string | null
    stripeBillingCycle: string | null
    userSeatsLimit: number | null
    activeFlowsLimit: number | null
    tasksLimit: number | null
    includedAiCredits: number | null
    agentsLimit: number | null
    mcpLimit: number | null
    tablesLimit: number | null
    aiCreditsOverageLimit: number | null
    eligibleForTrial: string | null
    stripeSubscriptionStartDate: number | null
    stripeSubscriptionEndDate: number | null
    stripeSubscriptionCancelDate: number | null
    // Feature flags
    environmentsEnabled: boolean | null
    analyticsEnabled: boolean | null
    showPoweredBy: boolean | null
    auditLogEnabled: boolean | null
    managePiecesEnabled: boolean | null
    manageTemplatesEnabled: boolean | null
    customAppearanceEnabled: boolean | null
    customDomainsEnabled: boolean | null
    globalConnectionsEnabled: boolean | null
    customRolesEnabled: boolean | null
    apiKeysEnabled: boolean | null
    ssoEnabled: boolean | null
    tablesEnabled: boolean | null
    todosEnabled: boolean | null
    agentsEnabled: boolean | null
    mcpsEnabled: boolean | null
}

// Try to get platform plan from database - table might not exist in COMMUNITY edition
async function getPlatformPlan(platformId: string): Promise<PlatformPlanData | null> {
    try {
        const connection = databaseConnection()
        if (!connection.isInitialized) {
            return null
        }
        const result = await connection.query(
            'SELECT * FROM platform_plan WHERE "platformId" = $1 LIMIT 1',
            [platformId]
        )
        return result.length > 0 ? (result[0] as PlatformPlanData) : null
    } catch (error) {
        // Table doesn't exist or query failed - that's okay
        return null
    }
}

// Simplified billing information structure that works in all editions
interface SubscriptionBillingInfo {
    plan: {
        plan: string | null
        stripeSubscriptionStatus: string | null
        stripeSubscriptionId: string | null
        stripeBillingCycle: string | null
        userSeatsLimit: number | null
        activeFlowsLimit: number | null
        tasksLimit: number | null
        includedAiCredits: number | null
        agentsLimit: number | null
        mcpLimit: number | null
        tablesLimit: number | null
        aiCreditsOverageLimit: number | null
        eligibleForTrial: string | null
        licenseKey: string | null
        // Feature flags
        environmentsEnabled: boolean
        analyticsEnabled: boolean
        showPoweredBy: boolean
        auditLogEnabled: boolean
        managePiecesEnabled: boolean
        manageTemplatesEnabled: boolean
        customAppearanceEnabled: boolean
        customDomainsEnabled: boolean
        globalConnectionsEnabled: boolean
        customRolesEnabled: boolean
        apiKeysEnabled: boolean
        ssoEnabled: boolean
        tablesEnabled: boolean
        todosEnabled: boolean
        agentsEnabled: boolean
        mcpsEnabled: boolean
    }
    usage: {
        tasks: number
        aiCredits: number
        activeFlows: number
        mcps: number
        projects: number
        seats: number
        tables: number
        agents: number
    }
    nextBillingAmount: number
    nextBillingDate: number
    cancelAt?: number
}

export const subscriptionBillingInfoController: FastifyPluginAsyncTypebox = async (app) => {
    app.get('/subscription-plans/billing-info', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Object({
                    plan: Type.Object({
                        plan: Type.Union([Type.String(), Type.Null()]),
                        stripeSubscriptionStatus: Type.Union([Type.String(), Type.Null()]),
                        stripeSubscriptionId: Type.Union([Type.String(), Type.Null()]),
                        stripeBillingCycle: Type.Union([Type.String(), Type.Null()]),
                        userSeatsLimit: Type.Union([Type.Number(), Type.Null()]),
                        activeFlowsLimit: Type.Union([Type.Number(), Type.Null()]),
                        tasksLimit: Type.Union([Type.Number(), Type.Null()]),
                        includedAiCredits: Type.Union([Type.Number(), Type.Null()]),
                        agentsLimit: Type.Union([Type.Number(), Type.Null()]),
                        mcpLimit: Type.Union([Type.Number(), Type.Null()]),
                        tablesLimit: Type.Union([Type.Number(), Type.Null()]),
                        aiCreditsOverageLimit: Type.Union([Type.Number(), Type.Null()]),
                        eligibleForTrial: Type.Union([Type.String(), Type.Null()]),
                        licenseKey: Type.Union([Type.String(), Type.Null()]),
                        // Feature flags
                        environmentsEnabled: Type.Boolean(),
                        analyticsEnabled: Type.Boolean(),
                        showPoweredBy: Type.Boolean(),
                        auditLogEnabled: Type.Boolean(),
                        managePiecesEnabled: Type.Boolean(),
                        manageTemplatesEnabled: Type.Boolean(),
                        customAppearanceEnabled: Type.Boolean(),
                        customDomainsEnabled: Type.Boolean(),
                        globalConnectionsEnabled: Type.Boolean(),
                        customRolesEnabled: Type.Boolean(),
                        apiKeysEnabled: Type.Boolean(),
                        ssoEnabled: Type.Boolean(),
                        tablesEnabled: Type.Boolean(),
                        todosEnabled: Type.Boolean(),
                        agentsEnabled: Type.Boolean(),
                        mcpsEnabled: Type.Boolean(),
                    }),
                    usage: Type.Object({
                        tasks: Type.Number(),
                        aiCredits: Type.Number(),
                        activeFlows: Type.Number(),
                        mcps: Type.Number(),
                        projects: Type.Number(),
                        seats: Type.Number(),
                        tables: Type.Number(),
                        agents: Type.Number(),
                    }),
            nextBillingAmount: Type.Number(),
            nextBillingDate: Type.Number(),
            cancelAt: Type.Optional(Type.Number()),
                }),
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id

        try {
            // Get platform info (available in all editions)
            const platform = await platformService.getOneOrThrow(platformId)

            // Try to get platform plan from database (table might not exist in COMMUNITY)
            const platformPlan = await getPlatformPlan(platformId)

            // Get usage using our standalone service
            const usageService = subscriptionUsageService(request.log)
            const usage = await usageService.getAllPlatformUsage(platformId)

            // Calculate billing dates if subscription exists
            // Default to current time if no subscription end date
            const nextBillingDate = platformPlan?.stripeSubscriptionEndDate ?? Math.floor(Date.now() / 1000)
            const cancelAt = platformPlan?.stripeSubscriptionCancelDate ?? undefined

            // For now, next billing amount is 0 (would need Stripe API call to calculate)
            const nextBillingAmount = 0

            const response: SubscriptionBillingInfo = {
                plan: {
                    plan: platformPlan?.plan || null,
                    stripeSubscriptionStatus: platformPlan?.stripeSubscriptionStatus || null,
                    stripeSubscriptionId: platformPlan?.stripeSubscriptionId || null,
                    stripeBillingCycle: platformPlan?.stripeBillingCycle || null,
                    userSeatsLimit: platformPlan?.userSeatsLimit ?? null,
                    activeFlowsLimit: platformPlan?.activeFlowsLimit ?? null,
                    tasksLimit: platformPlan?.tasksLimit ?? null,
                    includedAiCredits: platformPlan?.includedAiCredits ?? null,
                    agentsLimit: platformPlan?.agentsLimit ?? null,
                    mcpLimit: platformPlan?.mcpLimit ?? null,
                    tablesLimit: platformPlan?.tablesLimit ?? null,
                    aiCreditsOverageLimit: platformPlan?.aiCreditsOverageLimit ?? null,
                    eligibleForTrial: platformPlan?.eligibleForTrial || null,
                    licenseKey: null, // License key is stored in platform plan, not platform entity
                    // Feature flags
                    environmentsEnabled: platformPlan?.environmentsEnabled ?? false,
                    analyticsEnabled: platformPlan?.analyticsEnabled ?? false,
                    showPoweredBy: platformPlan?.showPoweredBy ?? true,
                    auditLogEnabled: platformPlan?.auditLogEnabled ?? false,
                    managePiecesEnabled: platformPlan?.managePiecesEnabled ?? false,
                    manageTemplatesEnabled: platformPlan?.manageTemplatesEnabled ?? false,
                    customAppearanceEnabled: platformPlan?.customAppearanceEnabled ?? false,
                    customDomainsEnabled: platformPlan?.customDomainsEnabled ?? false,
                    globalConnectionsEnabled: platformPlan?.globalConnectionsEnabled ?? false,
                    customRolesEnabled: platformPlan?.customRolesEnabled ?? false,
                    apiKeysEnabled: platformPlan?.apiKeysEnabled ?? false,
                    ssoEnabled: platformPlan?.ssoEnabled ?? false,
                    tablesEnabled: platformPlan?.tablesEnabled ?? false,
                    todosEnabled: platformPlan?.todosEnabled ?? false,
                    agentsEnabled: platformPlan?.agentsEnabled ?? false,
                    mcpsEnabled: platformPlan?.mcpsEnabled ?? false,
                },
                usage,
                nextBillingAmount,
                nextBillingDate,
                cancelAt,
            }

            return reply.status(StatusCodes.OK).send(response)
        } catch (error: any) {
            request.log.error(error, 'Error fetching subscription billing info')
            
            // Return minimal response on error
            let usage
            try {
                const usageService = subscriptionUsageService(request.log)
                usage = await usageService.getAllPlatformUsage(request.principal.platform.id)
            } catch (usageError) {
                request.log.error(usageError, 'Error getting usage')
                usage = {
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
            
            return reply.status(StatusCodes.OK).send({
                plan: {
                    plan: null,
                    stripeSubscriptionStatus: null,
                    stripeSubscriptionId: null,
                    stripeBillingCycle: null,
                    userSeatsLimit: null,
                    activeFlowsLimit: null,
                    tasksLimit: null,
                    includedAiCredits: null,
                    agentsLimit: null,
                    mcpLimit: null,
                    tablesLimit: null,
                    aiCreditsOverageLimit: null,
                    eligibleForTrial: null,
                    licenseKey: null,
                    // Feature flags - default to false
                    environmentsEnabled: false,
                    analyticsEnabled: false,
                    showPoweredBy: true,
                    auditLogEnabled: false,
                    managePiecesEnabled: false,
                    manageTemplatesEnabled: false,
                    customAppearanceEnabled: false,
                    customDomainsEnabled: false,
                    globalConnectionsEnabled: false,
                    customRolesEnabled: false,
                    apiKeysEnabled: false,
                    ssoEnabled: false,
                    tablesEnabled: false,
                    todosEnabled: false,
                    agentsEnabled: false,
                    mcpsEnabled: false,
                },
                usage,
                nextBillingAmount: 0,
                nextBillingDate: Math.floor(Date.now() / 1000),
                cancelAt: undefined,
            })
        }
    })

    // Custom AI credits usage endpoint (replaces EE-only endpoint)
    app.get('/subscription-plans/ai-credits-usage', {
        schema: {
            querystring: Type.Object({
                cursor: Type.Optional(Type.String()),
                limit: Type.Optional(Type.Number({ minimum: 1, maximum: 100, default: 10 })),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    data: Type.Array(Type.Object({
                        id: Type.String(),
                        created: Type.String(),
                        projectId: Type.String(),
                        platformId: Type.String(),
                        provider: Type.String(),
                        model: Type.String(),
                        metadata: Type.Record(Type.String(), Type.Any()),
                        credits: Type.Number(),
                        projectName: Type.Optional(Type.String()),
                    })),
                    next: Type.Union([Type.String(), Type.Null()]),
                    previous: Type.Union([Type.String(), Type.Null()]),
                }),
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        const limit = request.query.limit ?? 10
        const cursor = request.query.cursor

        try {
            // Get project IDs for the platform
            const projectIds = await projectService.getProjectIdsByPlatform(platformId)

            if (projectIds.length === 0) {
                return reply.status(StatusCodes.OK).send({
                    data: [],
                    next: null,
                    previous: null,
                })
            }

            const decodedCursor = paginationHelper.decodeCursor(cursor ?? null)
            const paginator = buildPaginator<AIUsageSchema>({
                entity: AIUsageEntity,
                query: {
                    limit,
                    order: Order.DESC,
                    orderBy: 'created',
                    afterCursor: decodedCursor.nextCursor,
                    beforeCursor: decodedCursor.previousCursor,
                },
            })

            // ai_usage doesn't have platformId directly, need to join through project
            const query = aiUsageRepo()
                .createQueryBuilder('ai_usage')
                .leftJoinAndSelect('ai_usage.project', 'project')
                .where('project."platformId" = :platformId', { platformId })

            const { data, cursor: newCursor } = await paginator.paginate(query)
            
            // Calculate credits from cost (cost * 1000 = credits)
            const result = data.map((row: any) => {
                const cost = parseFloat(row.cost) || 0
                const credits = Math.round(cost * 1000 * 1000) / 1000 // Round to 3 decimal places
                
                return {
                    id: row.id,
                    created: row.created,
                    projectId: row.projectId,
                    platformId: row.platformId,
                    provider: row.provider,
                    model: row.model,
                    metadata: row.metadata || {},
                    credits,
                    projectName: row.project?.displayName || null,
                }
            })

            return reply.status(StatusCodes.OK).send(
                paginationHelper.createPage<typeof result[0]>(result, newCursor)
            )
        } catch (error) {
            request.log.error(error, 'Error fetching AI credits usage')
            // Return empty response on error
            return reply.status(StatusCodes.OK).send({
                data: [],
                next: null,
                previous: null,
            })
        }
    })
}

