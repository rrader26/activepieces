import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import { subscriptionCheckoutService } from './subscription-checkout-service'
import { subscriptionPlanService } from './subscription-plan-service'

interface FastifyRequest {
    principal: {
        id: string
        platform: {
            id: string
        }
    }
    log: any
}

const CreateCheckoutSessionRequestSchema = Type.Object({
    subscriptionPlanId: Type.String(),
    billingCycle: Type.Union([Type.Literal('monthly'), Type.Literal('annual')]),
})

export const subscriptionBillingController: FastifyPluginAsyncTypebox = async (app) => {
    // Get available subscription plans (public endpoint)
    app.get('/subscription-plans', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Array(Type.Object({
                    id: Type.String(),
                    name: Type.String(),
                    description: Type.Optional(Type.String()),
                    monthlyPrice: Type.Number(),
                    annualPrice: Type.Number(),
                    features: Type.Any(),
                    trialDays: Type.Optional(Type.Number()),
                })),
            },
        },
    }, async (request, reply) => {
        const plans = await subscriptionPlanService.getActive()
        return reply.status(StatusCodes.OK).send(plans.map(plan => ({
            id: plan.id,
            name: plan.name,
            description: plan.description,
            monthlyPrice: plan.monthlyPrice,
            annualPrice: plan.annualPrice,
            features: plan.features,
            trialDays: plan.trialDays,
        })))
    })

    // Create checkout session
    app.post('/subscription-plans/checkout', {
        schema: {
            body: CreateCheckoutSessionRequestSchema,
            response: {
                [StatusCodes.OK]: Type.Object({
                    url: Type.String(),
                }),
            },
        },
    }, async (request: FastifyRequest, reply) => {
        const userId = request.principal.id
        const platformId = request.principal.platform.id

        const checkoutUrl = await subscriptionCheckoutService.createCheckoutSession(
            userId,
            platformId,
            request.body.subscriptionPlanId,
            request.body.billingCycle,
            request.log,
        )

        return reply.status(StatusCodes.OK).send({ url: checkoutUrl })
    })

    // Create customer portal session
    app.post('/subscription-plans/portal', {
        schema: {
            response: {
                [StatusCodes.OK]: Type.Object({
                    url: Type.String(),
                }),
            },
        },
    }, async (request: FastifyRequest, reply) => {
        const userId = request.principal.id
        const platformId = request.principal.platform.id

        const portalUrl = await subscriptionCheckoutService.createPortalSession(
            userId,
            platformId,
            request.log,
        )

        return reply.status(StatusCodes.OK).send({ url: portalUrl })
    })
}

