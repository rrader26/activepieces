import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { platformService } from '../../platform/platform.service'
import { subscriptionUsageService } from './subscription-usage-service'
import { databaseConnection } from '../../database/database-connection'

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
    projectsLimit: number | null
    tasksLimit: number | null
    includedAiCredits: number | null
    eligibleForTrial: string | null
    stripeSubscriptionStartDate: number | null
    stripeSubscriptionEndDate: number | null
    stripeSubscriptionCancelDate: number | null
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
        projectsLimit: number | null
        tasksLimit: number | null
        includedAiCredits: number | null
        eligibleForTrial: string | null
        licenseKey: string | null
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
    nextBillingDate: number | null
    cancelAt: number | null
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
                        projectsLimit: Type.Union([Type.Number(), Type.Null()]),
                        tasksLimit: Type.Union([Type.Number(), Type.Null()]),
                        includedAiCredits: Type.Union([Type.Number(), Type.Null()]),
                        eligibleForTrial: Type.Union([Type.String(), Type.Null()]),
                        licenseKey: Type.Union([Type.String(), Type.Null()]),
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
                    nextBillingDate: Type.Union([Type.Number(), Type.Null()]),
                    cancelAt: Type.Union([Type.Number(), Type.Null()]),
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
            let nextBillingDate: number | null = null
            let cancelAt: number | null = null
            if (platformPlan?.stripeSubscriptionEndDate) {
                nextBillingDate = platformPlan.stripeSubscriptionEndDate
            }
            if (platformPlan?.stripeSubscriptionCancelDate) {
                cancelAt = platformPlan.stripeSubscriptionCancelDate
            }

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
                    projectsLimit: platformPlan?.projectsLimit ?? null,
                    tasksLimit: platformPlan?.tasksLimit ?? null,
                    includedAiCredits: platformPlan?.includedAiCredits ?? null,
                    eligibleForTrial: platformPlan?.eligibleForTrial || null,
                    licenseKey: platform.licenseKey || null,
                },
                usage,
                nextBillingAmount,
                nextBillingDate,
                cancelAt,
            }

            return reply.status(StatusCodes.OK).send(response)
        } catch (error) {
            request.log.error(error, 'Error fetching subscription billing info')
            
            // Return minimal response on error
            return reply.status(StatusCodes.OK).send({
                plan: {
                    plan: null,
                    stripeSubscriptionStatus: null,
                    stripeSubscriptionId: null,
                    stripeBillingCycle: null,
                    userSeatsLimit: null,
                    activeFlowsLimit: null,
                    projectsLimit: null,
                    tasksLimit: null,
                    includedAiCredits: null,
                    eligibleForTrial: null,
                    licenseKey: null,
                },
                usage: {
                    tasks: 0,
                    aiCredits: 0,
                    activeFlows: 0,
                    mcps: 0,
                    projects: 0,
                    seats: 0,
                    tables: 0,
                    agents: 0,
                },
                nextBillingAmount: 0,
                nextBillingDate: null,
                cancelAt: null,
            })
        }
    })
}

