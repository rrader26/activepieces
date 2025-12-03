import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { EndpointScope, PrincipalType, SERVICE_KEY_SECURITY_OPENAPI, PlatformPlan, PlatformBillingInformation } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { platformService } from '../../platform/platform.service'
import { subscriptionUsageService } from './subscription-usage-service'
import { platformSubscriptionService, PlatformSubscriptionData } from './platform-subscription-service'
import { databaseConnection } from '../../database/database-connection'
import { AIUsageEntity, AIUsageSchema } from '../../ai/ai-usage-entity'
import { repoFactory } from '../../core/db/repo-factory'
import { buildPaginator } from '../../helper/pagination/build-paginator'
import { paginationHelper } from '../../helper/pagination/pagination-utils'
import { Order } from '../../helper/pagination/paginator'
import { projectService } from '../../project/project-service'

const aiUsageRepo = repoFactory<AIUsageSchema>(AIUsageEntity)

// Keep old interface for backward compatibility (can be removed later)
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

// Get platform subscription from our custom table
async function getPlatformSubscription(platformId: string, log: FastifyBaseLogger): Promise<PlatformSubscriptionData | null> {
    return platformSubscriptionService(log).getByPlatformId(platformId)
}

export const subscriptionBillingInfoController: FastifyPluginAsyncTypebox = async (app) => {
    app.get('/subscription-plans/billing-info', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['subscription-billing-info'],
            description: 'Get platform billing information',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: PlatformBillingInformation,
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id

        try {
            // Get platform info (available in all editions)
            const platform = await platformService.getOneOrThrow(platformId)

            // Get platform subscription from our custom table
            const platformSubscription = await getPlatformSubscription(platformId, request.log)

            // Get usage using our standalone service
            const usageService = subscriptionUsageService(request.log)
            const usage = await usageService.getAllPlatformUsage(platformId)

            // Calculate billing dates if subscription exists
            // Default to current time if no subscription end date
            const nextBillingDate = platformSubscription?.stripeSubscriptionEndDate ?? Math.floor(Date.now() / 1000)
            const cancelAt = platformSubscription?.stripeSubscriptionCancelDate ?? undefined

            // For now, next billing amount is 0 (would need Stripe API call to calculate)
            const nextBillingAmount = 0

            // Construct PlatformPlan object
            const now = new Date().toISOString()
            const plan: PlatformPlan = {
                id: platformSubscription?.id || platformId,
                platformId: platformId,
                created: now,
                updated: now,
                plan: platformSubscription?.planName || undefined,
                stripeSubscriptionStatus: platformSubscription?.stripeSubscriptionStatus || undefined,
                stripeSubscriptionId: platformSubscription?.stripeSubscriptionId || undefined,
                stripeCustomerId: platformSubscription?.stripeCustomerId || undefined,
                stripeSubscriptionStartDate: platformSubscription?.stripeSubscriptionStartDate ?? undefined,
                stripeSubscriptionEndDate: platformSubscription?.stripeSubscriptionEndDate ?? undefined,
                stripeSubscriptionCancelDate: platformSubscription?.stripeSubscriptionCancelDate ?? undefined,
                stripePaymentMethod: platformSubscription?.stripePaymentMethod || undefined,
                stripeBillingCycle: platformSubscription?.stripeBillingCycle || 'monthly',
                userSeatsLimit: platformSubscription?.userSeatsLimit ?? null,
                activeFlowsLimit: platformSubscription?.activeFlowsLimit ?? null,
                projectsLimit: null, // Not in our custom table
                includedAiCredits: platformSubscription?.includedAiCredits ?? 200,
                mcpLimit: platformSubscription?.mcpLimit ?? null,
                tablesLimit: platformSubscription?.tablesLimit ?? null,
                aiCreditsOverageLimit: platformSubscription?.aiCreditsOverageLimit ?? undefined, // Type.Optional
                aiCreditsOverageState: platformSubscription?.aiCreditsOverageState || undefined,
                licenseKey: undefined, // License key not stored in our custom table
                licenseExpiresAt: undefined, // Not stored in our custom table
                dedicatedWorkers: null, // Not in our custom table (Nullable field)
                // Feature flags - ensure they match PlatformPlan type
                environmentsEnabled: platformSubscription?.environmentsEnabled ?? false,
                analyticsEnabled: platformSubscription?.analyticsEnabled ?? false,
                showPoweredBy: platformSubscription?.showPoweredBy ?? true,
                auditLogEnabled: platformSubscription?.auditLogEnabled ?? false,
                embeddingEnabled: false, // Not in our custom table, default to false
                managePiecesEnabled: platformSubscription?.managePiecesEnabled ?? false,
                manageTemplatesEnabled: platformSubscription?.manageTemplatesEnabled ?? false,
                manageProjectsEnabled: false, // Not in our custom table
                projectRolesEnabled: platformSubscription?.projectRolesEnabled ?? false,
                customAppearanceEnabled: platformSubscription?.customAppearanceEnabled ?? false,
                customDomainsEnabled: platformSubscription?.customDomainsEnabled ?? false,
                globalConnectionsEnabled: platformSubscription?.globalConnectionsEnabled ?? false,
                customRolesEnabled: platformSubscription?.customRolesEnabled ?? false,
                apiKeysEnabled: platformSubscription?.apiKeysEnabled ?? false,
                ssoEnabled: platformSubscription?.ssoEnabled ?? false,
                tablesEnabled: platformSubscription?.tablesEnabled ?? false,
                todosEnabled: platformSubscription?.todosEnabled ?? false,
                agentsEnabled: platformSubscription?.agentsEnabled ?? false,
                mcpsEnabled: platformSubscription?.mcpsEnabled ?? false,
                pagesEnabled: platformSubscription?.pagesEnabled ?? false,
                collectionsEnabled: platformSubscription?.collectionsEnabled ?? false,
            }

            const response: PlatformBillingInformation = {
                plan,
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
            
            // Create default plan for error response
            const now = new Date().toISOString()
            const defaultPlan: PlatformPlan = {
                id: request.principal.platform.id,
                platformId: request.principal.platform.id,
                created: now,
                updated: now,
                plan: undefined,
                stripeSubscriptionStatus: undefined,
                stripeSubscriptionId: undefined,
                stripeCustomerId: undefined,
                stripeSubscriptionStartDate: undefined,
                stripeSubscriptionEndDate: undefined,
                stripeSubscriptionCancelDate: undefined,
                stripePaymentMethod: undefined,
                stripeBillingCycle: 'monthly',
                userSeatsLimit: null,
                activeFlowsLimit: null,
                projectsLimit: null,
                includedAiCredits: 200,
                mcpLimit: null,
                tablesLimit: null,
                aiCreditsOverageLimit: undefined, // Type.Optional
                aiCreditsOverageState: undefined,
                licenseKey: undefined,
                licenseExpiresAt: undefined,
                dedicatedWorkers: null, // Nullable field
                // Feature flags - default to false
                environmentsEnabled: false,
                analyticsEnabled: false,
                showPoweredBy: true,
                auditLogEnabled: false,
                embeddingEnabled: false,
                managePiecesEnabled: false,
                manageTemplatesEnabled: false,
                manageProjectsEnabled: false,
                projectRolesEnabled: false,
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
                pagesEnabled: false,
                collectionsEnabled: false,
            }

            const errorResponse: PlatformBillingInformation = {
                plan: defaultPlan,
                usage,
                nextBillingAmount: 0,
                nextBillingDate: Math.floor(Date.now() / 1000),
                cancelAt: undefined,
            }

            return reply.status(StatusCodes.OK).send(errorResponse)
        }
    })

    // Custom AI credits usage endpoint (replaces EE-only endpoint)
    app.get('/subscription-plans/ai-credits-usage', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['subscription-billing-info'],
            description: 'Get AI credits usage for the platform',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            querystring: Type.Object({
                cursor: Type.Optional(Type.String()),
                limit: Type.Optional(Type.Number({ minimum: 1, maximum: 1000, default: 10 })),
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
                    platformId: row.project?.platformId || platformId, // Get platformId from joined project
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

