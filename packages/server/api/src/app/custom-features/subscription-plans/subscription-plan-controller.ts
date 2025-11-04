import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { subscriptionPlanService, CreateSubscriptionPlanRequest, UpdateSubscriptionPlanRequest } from './subscription-plan-service'
import { assertNotNullOrUndefined, EndpointScope, PrincipalType, PlatformRole } from '@activepieces/shared'
import { userService } from '../../user/user-service'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'

const SubscriptionPlanFeaturesSchema = Type.Object({
    tasksLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    activeFlowsLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    userSeatsLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    agentsLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    mcpLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    tablesLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    includedAiCredits: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    aiCreditsOverageLimit: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    environmentsEnabled: Type.Optional(Type.Boolean()),
    analyticsEnabled: Type.Optional(Type.Boolean()),
    showPoweredBy: Type.Optional(Type.Boolean()),
    auditLogEnabled: Type.Optional(Type.Boolean()),
    managePiecesEnabled: Type.Optional(Type.Boolean()),
    manageTemplatesEnabled: Type.Optional(Type.Boolean()),
    customAppearanceEnabled: Type.Optional(Type.Boolean()),
    manageProjectsEnabled: Type.Optional(Type.Boolean()),
    projectRolesEnabled: Type.Optional(Type.Boolean()),
    customDomainsEnabled: Type.Optional(Type.Boolean()),
    globalConnectionsEnabled: Type.Optional(Type.Boolean()),
    customRolesEnabled: Type.Optional(Type.Boolean()),
    apiKeysEnabled: Type.Optional(Type.Boolean()),
    ssoEnabled: Type.Optional(Type.Boolean()),
    tablesEnabled: Type.Optional(Type.Boolean()),
    todosEnabled: Type.Optional(Type.Boolean()),
    agentsEnabled: Type.Optional(Type.Boolean()),
    mcpsEnabled: Type.Optional(Type.Boolean()),
})

const CreateSubscriptionPlanRequestSchema = Type.Object({
    name: Type.String({ minLength: 1 }),
    description: Type.Optional(Type.String()),
    isActive: Type.Optional(Type.Boolean()),
    isDefault: Type.Optional(Type.Boolean()),
    monthlyPrice: Type.Number({ minimum: 0 }),
    annualPrice: Type.Number({ minimum: 0 }),
    stripeProductId: Type.Optional(Type.String()),
    stripeMonthlyPriceId: Type.Optional(Type.String()),
    stripeAnnualPriceId: Type.Optional(Type.String()),
    features: SubscriptionPlanFeaturesSchema,
    displayOrder: Type.Optional(Type.Number()),
    trialDays: Type.Optional(Type.Number({ minimum: 0 })),
})

const UpdateSubscriptionPlanRequestSchema = Type.Object({
    id: Type.String(),
    name: Type.Optional(Type.String({ minLength: 1 })),
    description: Type.Optional(Type.String()),
    isActive: Type.Optional(Type.Boolean()),
    isDefault: Type.Optional(Type.Boolean()),
    monthlyPrice: Type.Optional(Type.Number({ minimum: 0 })),
    annualPrice: Type.Optional(Type.Number({ minimum: 0 })),
    stripeProductId: Type.Optional(Type.String()),
    stripeMonthlyPriceId: Type.Optional(Type.String()),
    stripeAnnualPriceId: Type.Optional(Type.String()),
    features: Type.Optional(SubscriptionPlanFeaturesSchema),
    displayOrder: Type.Optional(Type.Number()),
    trialDays: Type.Optional(Type.Number({ minimum: 0 })),
})

const SubscriptionPlanResponseSchema = Type.Object({
    id: Type.String(),
    created: Type.String(),
    updated: Type.String(),
    name: Type.String(),
    description: Type.Optional(Type.String()),
    isActive: Type.Boolean(),
    isDefault: Type.Boolean(),
    monthlyPrice: Type.Number(),
    annualPrice: Type.Number(),
    stripeMonthlyPriceId: Type.Optional(Type.String()),
    stripeAnnualPriceId: Type.Optional(Type.String()),
    stripeProductId: Type.Optional(Type.String()),
    features: SubscriptionPlanFeaturesSchema,
    displayOrder: Type.Optional(Type.Number()),
    trialDays: Type.Optional(Type.Number()),
})

async function assertAdmin(principal: { type: string; id: string; platform: { id: string } }): Promise<void> {
    if (principal.type === PrincipalType.SERVICE) {
        return
    }
    
    const user = await userService.getOneOrFail({
        id: principal.id,
    })
    
    if (user.platformRole !== PlatformRole.ADMIN) {
        throw new ActivepiecesError({
            code: ErrorCode.AUTHORIZATION,
            params: {
                message: 'Admin access required',
            },
        })
    }
}

export const subscriptionPlanController: FastifyPluginAsyncTypebox = async (app) => {
    app.get('/admin/subscription-plans', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Array(SubscriptionPlanResponseSchema),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        const plans = await subscriptionPlanService.getAll()
        return reply.status(StatusCodes.OK).send(plans.map(plan => ({
            ...plan,
            created: plan.created.toISOString(),
            updated: plan.updated.toISOString(),
        })))
    })

    app.get('/admin/subscription-plans/active', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Array(SubscriptionPlanResponseSchema),
            },
        },
    }, async (request, reply) => {
        // Public endpoint - no admin check needed
        const plans = await subscriptionPlanService.getActive()
        return reply.status(StatusCodes.OK).send(plans.map(plan => ({
            ...plan,
            created: plan.created.toISOString(),
            updated: plan.updated.toISOString(),
        })))
    })

    app.get('/admin/subscription-plans/:id', {
        schema: {
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: SubscriptionPlanResponseSchema,
                [StatusCodes.NOT_FOUND]: Type.Object({
                    message: Type.String(),
                }),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        const plan = await subscriptionPlanService.getById(request.params.id)
        
        if (!plan) {
            return reply.status(StatusCodes.NOT_FOUND).send({
                message: `Subscription plan with id ${request.params.id} not found`,
            })
        }

        return reply.status(StatusCodes.OK).send({
            ...plan,
            created: plan.created.toISOString(),
            updated: plan.updated.toISOString(),
        })
    })

    app.post('/admin/subscription-plans', {
        schema: {
            body: CreateSubscriptionPlanRequestSchema,
            response: {
                [StatusCodes.CREATED]: SubscriptionPlanResponseSchema,
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        const plan = await subscriptionPlanService.create(request.body)
        return reply.status(StatusCodes.CREATED).send({
            ...plan,
            created: plan.created.toISOString(),
            updated: plan.updated.toISOString(),
        })
    })

    app.post('/admin/subscription-plans/update', {
        schema: {
            body: UpdateSubscriptionPlanRequestSchema,
            response: {
                [StatusCodes.OK]: SubscriptionPlanResponseSchema,
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        const plan = await subscriptionPlanService.update(request.body)
        return reply.status(StatusCodes.OK).send({
            ...plan,
            created: plan.created.toISOString(),
            updated: plan.updated.toISOString(),
        })
    })

    app.delete('/admin/subscription-plans/:id', {
        schema: {
            params: Type.Object({
                id: Type.String(),
            }),
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply) => {
        await assertAdmin(request.principal)
        await subscriptionPlanService.delete(request.params.id)
        return reply.status(StatusCodes.NO_CONTENT).send()
    })
}

