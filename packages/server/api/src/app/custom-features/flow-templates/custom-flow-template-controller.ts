import {
    FastifyPluginAsyncTypebox,
    Type,
} from '@fastify/type-provider-typebox'
import { StatusCodes } from 'http-status-codes'
import {
    assertNotNullOrUndefined,
    EndpointScope,
    ListFlowTemplatesRequest,
    PrincipalType,
    PlatformRole,
    SERVICE_KEY_SECURITY_OPENAPI,
    TemplateType,
    ALL_PRINCIPAL_TYPES,
} from '@activepieces/shared'
import { customFlowTemplateService, CreateCustomFlowTemplateRequest, CustomFlowTemplateResponse } from './custom-flow-template-service'
import { templatePurchaseService } from './template-purchase-service'
import { ActivepiecesError, ErrorCode } from '@activepieces/shared'
import { userService } from '../../user/user-service'
import Stripe from 'stripe'
import { AppSystemProp } from '@activepieces/server-shared'
import { system } from '../../helper/system/system'

const CreateCustomFlowTemplateRequestSchema = Type.Object({
    description: Type.Optional(Type.String()),
    type: Type.Union([Type.Literal(TemplateType.PLATFORM), Type.Literal(TemplateType.PROJECT)]),
    template: Type.Any(), // FlowVersionTemplate - complex type, using Any for now
    blogUrl: Type.Optional(Type.String()),
    tags: Type.Optional(Type.Array(Type.String())),
    id: Type.Optional(Type.String()),
    metadata: Type.Optional(Type.Union([Type.Null(), Type.Record(Type.String(), Type.Any())])),
    // Marketplace fields
    isPublic: Type.Optional(Type.Boolean()),
    monetizationType: Type.Optional(Type.Union([Type.Literal('FREE'), Type.Literal('RENT'), Type.Literal('SELL'), Type.Null()])),
    costPerExecution: Type.Optional(Type.Union([Type.Number({ minimum: 0 }), Type.Null()])),
    oneTimePurchasePrice: Type.Optional(Type.Union([Type.Number({ minimum: 0 }), Type.Null()])),
})

const GetIdParamsSchema = Type.Object({
    id: Type.String(),
})

const ListResponseSchema = Type.Object({
    data: Type.Array(Type.Any()),
    next: Type.Union([Type.String(), Type.Null()]),
    previous: Type.Union([Type.String(), Type.Null()]),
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

export const customFlowTemplateController: FastifyPluginAsyncTypebox = async (app) => {
    // Get template by ID
    app.get('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE, PrincipalType.UNKNOWN],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Get a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            response: {
                [StatusCodes.OK]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const template = await customFlowTemplateService.getById(
            request.params.id,
            request.log,
        )
        return reply.status(StatusCodes.OK).send(template)
    })

    // List templates
    app.get('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE, PrincipalType.UNKNOWN],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'List custom flow templates',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            querystring: Type.Intersect([
                ListFlowTemplatesRequest,
                Type.Object({
                    limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000 })),
                    cursor: Type.Optional(Type.String()),
                    publicOnly: Type.Optional(Type.Boolean()),
                }),
            ]),
            response: {
                [StatusCodes.OK]: ListResponseSchema,
            },
        },
    }, async (request, reply) => {
        // Log all requests to this endpoint for debugging
        request.log.info({
            url: request.url,
            method: request.method,
            query: request.query,
            principalType: request.principal.type,
            principalId: request.principal.id,
        }, 'GET /v1/custom-flow-templates endpoint called')
        
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Extract pagination params and template filter params
        const { limit, cursor, publicOnly, ...templateFilters } = request.query
        const listRequest: ListFlowTemplatesRequest = templateFilters
        
        // Parse publicOnly from query string if not in request.query (TypeBox might not include it)
        // Try to get it from request.query first, then from URL as fallback
        let publicOnlyValue: boolean | string | undefined = publicOnly as boolean | string | undefined
        
        // If not found in request.query, parse from URL
        if (publicOnlyValue === undefined && request.url.includes('publicOnly=')) {
            const urlParams = new URLSearchParams(request.url.split('?')[1] || '')
            const publicOnlyParam = urlParams.get('publicOnly')
            if (publicOnlyParam !== null) {
                publicOnlyValue = publicOnlyParam
                request.log.debug({ publicOnlyFromUrl: publicOnlyParam }, 'Parsed publicOnly from URL')
            }
        }
        
        // Convert publicOnly to boolean (query params can be strings or booleans)
        const isPublicOnly = publicOnlyValue === true || publicOnlyValue === 'true' || publicOnlyValue === '1'
        
        // If publicOnly is true, list public templates from all platforms (marketplace)
        if (isPublicOnly) {
            request.log.info({
                platformId,
                requestingUserId: request.principal.id,
                publicOnlyValue: publicOnly,
                publicOnlyType: typeof publicOnly,
                isPublicOnly,
                queryParams: request.query,
                note: 'Marketplace query - listing public templates from ALL platforms (no platform filter)'
            }, 'Marketplace template list request')
            
            const result = await customFlowTemplateService.listPublic(
                listRequest,
                request.log,
            )
            
            request.log.info({
                resultCount: result.data.length,
                platformIdsInResults: [...new Set(result.data.map(t => t.platformId))],
                note: 'Marketplace query results - should include templates from multiple platforms'
            }, 'Marketplace template list response')
            
            return reply.status(StatusCodes.OK).send(result)
        }
        
        const result = await customFlowTemplateService.list(
            platformId,
            listRequest,
            request.log,
        )
        return reply.status(StatusCodes.OK).send(result)
    })

    // Create template
    app.post('/', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Create a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: CreateCustomFlowTemplateRequestSchema,
            response: {
                [StatusCodes.CREATED]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const { type } = request.body
        
        // Ensure platform templates can only be created by platform admins
        if (type === TemplateType.PLATFORM) {
            await assertAdmin(request.principal)
        }

        const result = await customFlowTemplateService.upsert(
            platformId,
            request.principal.projectId,
            request.principal.id,
            request.body,
            request.log,
        )

        return reply.status(StatusCodes.CREATED).send(result)
    })

    // Update template (uses upsert with id)
    app.put('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Update a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            body: CreateCustomFlowTemplateRequestSchema,
            response: {
                [StatusCodes.OK]: Type.Any(), // CustomFlowTemplateResponse
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Verify template exists and belongs to this platform
        const existing = await customFlowTemplateService.getById(request.params.id, request.log)
        
        if (existing.platformId !== platformId) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        const result = await customFlowTemplateService.upsert(
            platformId,
            request.principal.projectId,
            request.principal.id,
            {
                ...request.body,
                id: request.params.id,
            },
            request.log,
        )

        return reply.status(StatusCodes.OK).send(result)
    })

    // Delete template
    app.delete('/:id', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Delete a custom flow template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            response: {
                [StatusCodes.NO_CONTENT]: Type.Never(),
            },
        },
    }, async (request, reply) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        // Verify template exists and belongs to this platform
        const existing = await customFlowTemplateService.getById(request.params.id, request.log)
        
        if (existing.platformId !== platformId) {
            throw new ActivepiecesError({
                code: ErrorCode.AUTHORIZATION,
                params: {},
            })
        }

        await customFlowTemplateService.delete(request.params.id, request.log)
        return reply.status(StatusCodes.NO_CONTENT).send()
    })

    // Purchase/rent a template
    app.post('/:id/purchase', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Purchase or rent a template',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: GetIdParamsSchema,
            body: Type.Object({
                projectId: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    purchaseId: Type.String(),
                    flowId: Type.Union([Type.String(), Type.Null()]),
                    checkoutUrl: Type.Union([Type.String(), Type.Null()]),
                    status: Type.Union([Type.Literal('COMPLETED'), Type.Literal('PENDING_PAYMENT')]),
                }),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const userId = request.principal.id
        const result = await templatePurchaseService(request.log).purchaseTemplate(
            userId,
            platformId,
            {
                templateId: request.params.id,
                projectId: request.body.projectId,
            },
        )

        return result
    })

    // Checkout cart with multiple templates
    app.post('/cart/checkout', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Checkout multiple templates from cart',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                items: Type.Array(
                    Type.Object({
                        templateId: Type.String(),
                        projectId: Type.String(),
                    }),
                ),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    purchaseIds: Type.Array(Type.String()),
                    flowIds: Type.Array(Type.String()),
                    checkoutUrl: Type.Union([Type.String(), Type.Null()]),
                    status: Type.Union([Type.Literal('COMPLETED'), Type.Literal('PENDING_PAYMENT')]),
                    freeProcessed: Type.Number(),
                    rentProcessed: Type.Number(),
                    sellProcessed: Type.Number(),
                }),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const userId = request.principal.id
        const result = await templatePurchaseService(request.log).checkoutCart(
            userId,
            platformId,
            request.body.items,
            request.log,
        )

        return result
    })

    // Stripe webhook for template purchases
    app.post('/webhook/stripe', {
        config: {
            allowedPrincipals: ALL_PRINCIPAL_TYPES,
            rawBody: true,
        },
    }, async (request, reply) => {
        request.log.info({ 
            headers: Object.keys(request.headers),
            hasRawBody: !!request.rawBody,
            rawBodyType: typeof request.rawBody,
            rawBodyLength: request.rawBody ? (typeof request.rawBody === 'string' ? request.rawBody.length : (request.rawBody as Buffer)?.length) : 0
        }, 'Stripe webhook request received')
        
        const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
        const webhookSecret = system.get(AppSystemProp.STRIPE_WEBHOOK_SECRET)

        if (!stripeSecret || !webhookSecret) {
            request.log.warn({ 
                hasStripeSecret: !!stripeSecret,
                hasWebhookSecret: !!webhookSecret 
            }, 'Stripe webhook received but Stripe is not configured')
            return reply.status(StatusCodes.OK).send({ received: true })
        }

        const stripe = new Stripe(stripeSecret, {
            apiVersion: '2025-05-28.basil',
        })

        const signature = request.headers['stripe-signature'] as string
        if (!signature) {
            return reply.status(StatusCodes.BAD_REQUEST).send({
                error: 'Missing stripe-signature header',
            })
        }

        let event: Stripe.Event

        try {
            // Get raw body - it might be a string or Buffer depending on how FastifyRawBody is configured
            const rawBody = typeof request.rawBody === 'string'
                ? Buffer.from(request.rawBody)
                : (request.rawBody as Buffer)

            event = stripe.webhooks.constructEvent(
                rawBody,
                signature,
                webhookSecret,
            )
        } catch (err) {
            request.log.error(err, 'Webhook signature verification failed')
            return reply.status(StatusCodes.BAD_REQUEST).send({
                error: 'Webhook signature verification failed',
            })
        }

        try {
            request.log.info({ eventType: event.type, eventId: event.id }, 'Stripe webhook received')
            
            switch (event.type) {
                case 'checkout.session.completed': {
                    const session = event.data.object as Stripe.Checkout.Session
                    request.log.info({ 
                        sessionId: session.id, 
                        paymentStatus: session.payment_status,
                        metadata: session.metadata 
                    }, 'Processing checkout.session.completed event')
                    
                    // Check if this is a template purchase webhook
                    const metadata = session.metadata || {}
                    const purchaseType = metadata.type
                    
                    if (purchaseType === 'template_purchase' || purchaseType === 'template_cart_checkout') {
                        request.log.info({ purchaseType, sessionId: session.id }, 'Template purchase webhook detected, processing...')
                        await templatePurchaseService(request.log).handleCheckoutCompleted(
                            session,
                            request.log,
                        )
                        request.log.info({ sessionId: session.id }, 'Template purchase webhook processed successfully')
                    } else {
                        request.log.debug({ metadata, sessionId: session.id }, 'Ignoring checkout.session.completed - not a template purchase')
                    }
                    break
                }
                default:
                    request.log.debug({ eventType: event.type }, `Unhandled webhook event type: ${event.type}`)
            }

            return reply.status(StatusCodes.OK).send({ received: true })
        } catch (error) {
            request.log.error({ error, eventType: event.type, eventId: event.id }, 'Error handling webhook')
            return reply.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
                error: 'Error processing webhook',
            })
        }
    })

    // Get user's purchase history
    app.get('/purchases', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Get purchase history for current user',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            response: {
                [StatusCodes.OK]: Type.Array(
                    Type.Object({
                        purchaseId: Type.String(),
                        templateId: Type.String(),
                        templateName: Type.String(),
                        templateDescription: Type.String(),
                        monetizationType: Type.Union([Type.Literal('FREE'), Type.Literal('RENT'), Type.Literal('SELL')]),
                        purchasePrice: Type.Union([Type.Number(), Type.Null()]),
                        status: Type.Union([
                            Type.Literal('PENDING'),
                            Type.Literal('COMPLETED'),
                            Type.Literal('FAILED'),
                            Type.Literal('CANCELLED'),
                        ]),
                        purchasedAt: Type.String(),
                        expiresAt: Type.Union([Type.String(), Type.Null()]),
                    }),
                ),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const userId = request.principal.id
        const purchases = await templatePurchaseService(request.log).getPurchaseHistory(
            userId,
            platformId,
            request.log,
        )

        return purchases
    })

    // Re-install a purchased template
    app.post('/purchases/:purchaseId/reinstall', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Re-install a purchased template into a project',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            params: Type.Object({
                purchaseId: Type.String(),
            }),
            body: Type.Object({
                projectId: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    flowId: Type.String(),
                }),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const userId = request.principal.id
        const result = await templatePurchaseService(request.log).reinstallTemplate(
            userId,
            platformId,
            request.params.purchaseId,
            request.body.projectId,
            request.log,
        )

        return result
    })

    // Sync purchase from Stripe checkout session (fallback if webhook fails)
    app.post('/purchases/sync-checkout', {
        config: {
            allowedPrincipals: [PrincipalType.USER, PrincipalType.SERVICE],
            scope: EndpointScope.PLATFORM,
        },
        schema: {
            tags: ['custom-flow-templates'],
            description: 'Sync purchase status from Stripe checkout session',
            security: [SERVICE_KEY_SECURITY_OPENAPI],
            body: Type.Object({
                sessionId: Type.String(),
            }),
            response: {
                [StatusCodes.OK]: Type.Object({
                    success: Type.Boolean(),
                    purchasesUpdated: Type.Number(),
                    flowsCreated: Type.Number(),
                }),
            },
        },
    }, async (request) => {
        const platformId = request.principal.platform.id
        assertNotNullOrUndefined(platformId, 'platformId')

        const userId = request.principal.id
        const result = await templatePurchaseService(request.log).syncPurchaseFromCheckout(
            userId,
            platformId,
            request.body.sessionId,
            request.log,
        )

        return result
    })
}

