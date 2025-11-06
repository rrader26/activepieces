import { ActivepiecesError, apId, ErrorCode, isNil, FlowOperationType } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import Stripe from 'stripe'
import { LessThan } from 'typeorm'
import { repoFactory } from '../../core/db/repo-factory'
import { TemplatePurchaseEntity } from './template-purchase-entity'
import { TemplateExecutionEntity } from './template-execution-entity'
import { customFlowTemplateService, CustomFlowTemplateResponse } from './custom-flow-template-service'
import { flowService } from '../../flows/flow/flow.service'
import { flowVersionService } from '../../flows/flow-version/flow-version.service'
import { system } from '../../helper/system/system'
import { AppSystemProp, WorkerSystemProp } from '@activepieces/server-shared'

const templatePurchaseRepo = repoFactory(TemplatePurchaseEntity)
const templateExecutionRepo = repoFactory(TemplateExecutionEntity)

function getStripeInstance(): Stripe | null {
    const secretKey = system.get(AppSystemProp.STRIPE_SECRET_KEY)
    if (!secretKey) {
        return null
    }
    return new Stripe(secretKey, {
        apiVersion: '2025-05-28.basil',
    })
}

function getFrontendUrl(): string {
    const envUrl = system.get(WorkerSystemProp.FRONTEND_URL)
    if (envUrl && envUrl.includes('localhost')) {
        if (envUrl.includes(':8080')) {
            return 'http://localhost:4200'
        }
        return envUrl
    }
    return envUrl || 'http://localhost:4200'
}

export interface PurchaseTemplateRequest {
    templateId: string
    projectId: string
}

export interface PurchaseTemplateResponse {
    purchaseId: string
    flowId: string | null // null if payment required first
    checkoutUrl: string | null // Stripe checkout URL if payment required
    status: 'COMPLETED' | 'PENDING_PAYMENT'
}

export const templatePurchaseService = (log: FastifyBaseLogger) => ({
    /**
     * Purchase or rent a template and load it into the user's project
     */
    async purchaseTemplate(
        userId: string,
        platformId: string,
        request: PurchaseTemplateRequest,
    ): Promise<PurchaseTemplateResponse> {
        // Get the template
        const template = await customFlowTemplateService.getById(request.templateId, log)
        
        if (!template.isPublic) {
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: { message: 'Template not found or not available' },
            })
        }

        // Check if user already purchased this template
        const existingPurchase = await templatePurchaseRepo().findOne({
            where: {
                templateId: request.templateId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                status: 'COMPLETED',
            },
            order: { created: 'DESC' },
        })

        if (existingPurchase) {
            // User already purchased, check if we can reuse the flow or need to create a new one
            log.info({ purchaseId: existingPurchase.id, templateId: request.templateId }, 'User already purchased this template')
            // For now, create a new flow each time (user might want multiple instances)
        }

        // Handle FREE templates - instant access
        if (template.monetizationType === 'FREE' || !template.monetizationType) {
            const purchase = await templatePurchaseRepo().save({
                id: apId(),
                templateId: request.templateId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                buyerProjectId: request.projectId,
                monetizationType: 'FREE',
                purchasePrice: null,
                stripePaymentIntentId: null,
                stripeSubscriptionId: null,
                status: 'COMPLETED',
                expiresAt: null,
            })

            // Load template into project as a flow
            const flow = await this.loadTemplateIntoProject(request.templateId, request.projectId, userId, platformId, log)

            return {
                purchaseId: purchase.id,
                flowId: flow.id,
                checkoutUrl: null,
                status: 'COMPLETED',
            }
        }

        // Handle SELL templates - one-time purchase via Stripe
        if (template.monetizationType === 'SELL') {
            if (!template.oneTimePurchasePrice || template.oneTimePurchasePrice <= 0) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: { message: 'Template purchase price is not set' },
                })
            }

            const stripe = getStripeInstance()
            if (!stripe) {
                throw new ActivepiecesError({
                    code: ErrorCode.SYSTEM_PROP_INVALID,
                    params: { prop: 'STRIPE_SECRET_KEY' },
                })
            }

            // Create purchase record with PENDING status
            const purchase = await templatePurchaseRepo().save({
                id: apId(),
                templateId: request.templateId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                buyerProjectId: request.projectId,
                monetizationType: 'SELL',
                purchasePrice: template.oneTimePurchasePrice,
                stripePaymentIntentId: null,
                stripeSubscriptionId: null,
                status: 'PENDING',
                expiresAt: null,
            })

            // Create Stripe checkout session
            const checkoutSession = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items: [
                    {
                        price_data: {
                            currency: 'usd',
                            product_data: {
                                name: template.name,
                                description: template.description || 'Template purchase',
                            },
                            unit_amount: Math.round(template.oneTimePurchasePrice * 100), // Convert to cents
                        },
                        quantity: 1,
                    },
                ],
                mode: 'payment',
                success_url: `${getFrontendUrl()}/flows?purchaseId=${purchase.id}&status=success&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${getFrontendUrl()}/marketplace?canceled=true`,
                client_reference_id: purchase.id,
                metadata: {
                    purchaseId: purchase.id,
                    templateId: request.templateId,
                    userId,
                    platformId,
                    projectId: request.projectId,
                    type: 'template_purchase',
                },
            })

            // Update purchase with checkout session ID
            await templatePurchaseRepo().update(
                { id: purchase.id },
                { stripePaymentIntentId: checkoutSession.id },
            )

            return {
                purchaseId: purchase.id,
                flowId: null, // Will be created after payment
                checkoutUrl: checkoutSession.url,
                status: 'PENDING_PAYMENT',
            }
        }

        // Handle RENT templates - setup for per-execution billing
        if (template.monetizationType === 'RENT') {
            if (!template.costPerExecution || template.costPerExecution <= 0) {
                throw new ActivepiecesError({
                    code: ErrorCode.VALIDATION,
                    params: { message: 'Template rental cost is not set' },
                })
            }

            // For rental templates, we create the purchase immediately
            // Billing happens per execution
            const purchase = await templatePurchaseRepo().save({
                id: apId(),
                templateId: request.templateId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                buyerProjectId: request.projectId,
                monetizationType: 'RENT',
                purchasePrice: null,
                stripePaymentIntentId: null,
                stripeSubscriptionId: null,
                status: 'COMPLETED', // Rental access is granted immediately
                expiresAt: null, // Can add expiration logic later
            })

            // Load template into project as a flow
            const flow = await this.loadTemplateIntoProject(request.templateId, request.projectId, userId, platformId, log)

            return {
                purchaseId: purchase.id,
                flowId: flow.id,
                checkoutUrl: null,
                status: 'COMPLETED',
            }
        }

        throw new ActivepiecesError({
            code: ErrorCode.VALIDATION,
            params: { message: 'Invalid monetization type' },
        })
    },

    /**
     * Load a template into a project as a flow
     */
    async loadTemplateIntoProject(
        templateId: string,
        projectId: string,
        userId: string,
        platformId: string,
        log: FastifyBaseLogger,
    ) {
        const template = await customFlowTemplateService.getById(templateId, log)

        // Create a new flow from the template
        const flow = await flowService(log).create({
            projectId,
            request: {
                projectId,
                displayName: template.name,
                folderId: undefined,
                folderName: undefined,
                metadata: undefined,
            },
        })

        // Update flow version with template content using applyOperation
        const flowVersion = await flowVersionService(log).getFlowVersionOrThrow({
            flowId: flow.id,
            versionId: flow.version.id,
            removeConnectionsName: false,
        })

        // Import the full template structure
        // ImportFlowRequest expects: displayName, trigger (which contains the full flow structure), and schemaVersion
        // The trigger contains all steps/actions through its nested structure
        log.info({ templateId, flowId: flow.id, projectId, templateName: template.name }, 'Starting template import into project')
        
        try {
            await flowVersionService(log).applyOperation({
                flowVersion,
                projectId,
                userId,
                userOperation: {
                    type: FlowOperationType.IMPORT_FLOW,
                    request: {
                        displayName: template.name,
                        trigger: template.template.trigger,
                        schemaVersion: template.template.schemaVersion || '1.0.0',
                    },
                },
                entityManager: undefined,
                platformId,
            })

            log.info({ templateId, flowId: flow.id, projectId }, 'Template successfully loaded into project as flow')
        } catch (error) {
            log.error({ error, templateId, flowId: flow.id, projectId }, 'Failed to import template into project')
            throw error
        }

        return flow
    },

    /**
     * Track a template execution for billing (for RENT templates)
     */
    async trackExecution(
        templateId: string,
        flowId: string,
        flowRunId: string,
        userId: string,
        platformId: string,
        projectId: string,
        runStatus: 'SUCCESS' | 'FAILED' | 'CANCELLED',
    ): Promise<void> {
        // Find the active purchase for this template
        const purchase = await templatePurchaseRepo().findOne({
            where: {
                templateId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                status: 'COMPLETED',
            },
            order: { created: 'DESC' },
        })

        if (!purchase) {
            log.warn({ templateId, flowId, flowRunId }, 'No purchase found for template execution')
            return
        }

        // Only track successful runs for rental templates
        if (purchase.monetizationType !== 'RENT') {
            return // SELL templates are already paid, FREE templates are free
        }

        // Check if execution already tracked
        const existingExecution = await templateExecutionRepo().findOne({
            where: { flowRunId },
        })

        if (existingExecution) {
            log.debug({ flowRunId }, 'Execution already tracked')
            return
        }

        // Get template to get cost per execution
        const template = await customFlowTemplateService.getById(templateId, log)
        const costPerExecution = template.costPerExecution || 0

        // Create execution record
        await templateExecutionRepo().save({
            id: apId(),
            templateId,
            purchaseId: purchase.id,
            flowId,
            flowRunId,
            buyerUserId: userId,
            buyerPlatformId: platformId,
            buyerProjectId: projectId,
            runStatus,
            costPerExecution,
            charged: false,
            stripeChargeId: null,
            chargedAt: null,
        })

        log.info({
            templateId,
            flowRunId,
            runStatus,
            costPerExecution,
            purchaseId: purchase.id,
        }, 'Template execution tracked')

        // Only charge for successful runs
        if (runStatus === 'SUCCESS' && costPerExecution > 0) {
            // Queue for billing (we'll create a background job for this)
            // For now, we just track it
            log.info({ templateId, flowRunId, costPerExecution }, 'Rental execution queued for billing')
        }
    },

    /**
     * Get purchase history for a user
     */
    async getPurchaseHistory(
        userId: string,
        platformId: string,
        log?: FastifyBaseLogger,
    ): Promise<Array<{
        purchaseId: string
        templateId: string
        templateName: string
        templateDescription: string
        monetizationType: 'FREE' | 'RENT' | 'SELL'
        purchasePrice: number | null
        status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
        purchasedAt: string
        expiresAt: string | null
    }>> {
        // Clean up old PENDING purchases (older than 24 hours) before fetching
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
        const deleteResult = await templatePurchaseRepo().delete({
            buyerUserId: userId,
            buyerPlatformId: platformId,
            status: 'PENDING',
            created: LessThan(twentyFourHoursAgo),
        })

        if (deleteResult.affected && deleteResult.affected > 0 && log) {
            log.info({ 
                userId, 
                platformId, 
                deletedCount: deleteResult.affected 
            }, 'Cleaned up old PENDING purchases')
        }

        // Only get COMPLETED purchases for history
        const purchases = await templatePurchaseRepo().find({
            where: {
                buyerUserId: userId,
                buyerPlatformId: platformId,
                status: 'COMPLETED',
            },
            order: { created: 'DESC' },
        })

        if (log) {
            log.info({ 
                userId, 
                platformId, 
                purchaseCount: purchases.length
            }, 'Retrieved purchase history (COMPLETED only)')
        }

        // Get template details for each purchase
        const purchasesWithTemplates = await Promise.all(
            purchases.map(async (purchase) => {
                try {
                    const template = await customFlowTemplateService.getById(purchase.templateId, system.globalLogger())
                    return {
                        purchaseId: purchase.id,
                        templateId: purchase.templateId,
                        templateName: template.name,
                        templateDescription: template.description,
                        monetizationType: purchase.monetizationType,
                        purchasePrice: purchase.purchasePrice ? parseFloat(purchase.purchasePrice.toString()) : null,
                        status: purchase.status,
                        purchasedAt: purchase.created.toISOString(),
                        expiresAt: purchase.expiresAt ? purchase.expiresAt.toISOString() : null,
                    }
                } catch (error) {
                    system.globalLogger().warn({ error, templateId: purchase.templateId }, 'Failed to load template for purchase')
                    return {
                        purchaseId: purchase.id,
                        templateId: purchase.templateId,
                        templateName: 'Template Not Found',
                        templateDescription: '',
                        monetizationType: purchase.monetizationType,
                        purchasePrice: purchase.purchasePrice ? parseFloat(purchase.purchasePrice.toString()) : null,
                        status: purchase.status,
                        purchasedAt: purchase.created.toISOString(),
                        expiresAt: purchase.expiresAt ? purchase.expiresAt.toISOString() : null,
                    }
                }
            }),
        )

        return purchasesWithTemplates
    },

    /**
     * Re-install a purchased template into a project
     */
    async reinstallTemplate(
        userId: string,
        platformId: string,
        purchaseId: string,
        projectId: string,
        log: FastifyBaseLogger,
    ): Promise<{ flowId: string }> {
        log.info({ purchaseId, userId, platformId, projectId }, 'Reinstalling template')
        
        // Verify the purchase belongs to the user - only COMPLETED purchases can be re-installed
        const purchase = await templatePurchaseRepo().findOne({
            where: {
                id: purchaseId,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                status: 'COMPLETED',
            },
        })

        if (!purchase) {
            log.warn({ purchaseId, userId, platformId }, 'Purchase not found or not completed')
            throw new ActivepiecesError({
                code: ErrorCode.ENTITY_NOT_FOUND,
                params: { message: 'Purchase not found or not completed. Only completed purchases can be re-installed.' },
            })
        }

        log.info({ 
            purchaseId, 
            templateId: purchase.templateId,
            status: purchase.status 
        }, 'Found purchase for re-installation')

        // Check if template still exists
        const template = await customFlowTemplateService.getById(purchase.templateId, log)

        // Load template into project
        const flow = await this.loadTemplateIntoProject(
            purchase.templateId,
            projectId,
            userId,
            platformId,
            log,
        )

        log.info({ purchaseId, templateId: purchase.templateId, flowId: flow.id, projectId }, 'Template re-installed')

        return { flowId: flow.id }
    },

    /**
     * Sync purchase status from Stripe checkout session (fallback if webhook fails)
     */
    async syncPurchaseFromCheckout(
        userId: string,
        platformId: string,
        sessionId: string,
        log: FastifyBaseLogger,
    ): Promise<{ success: boolean; purchasesUpdated: number; flowsCreated: number }> {
        const stripe = getStripeInstance()
        if (!stripe) {
            throw new ActivepiecesError({
                code: ErrorCode.SYSTEM_PROP_INVALID,
                params: { prop: 'STRIPE_SECRET_KEY' },
            })
        }

        log.info({ sessionId, userId, platformId }, 'Syncing purchase from Stripe checkout session')

        try {
            // Retrieve the checkout session from Stripe
            const session = await stripe.checkout.sessions.retrieve(sessionId, {
                expand: ['payment_intent'],
            })

            if (session.payment_status !== 'paid') {
                log.warn({ sessionId, paymentStatus: session.payment_status }, 'Checkout session not paid')
                return { success: false, purchasesUpdated: 0, flowsCreated: 0 }
            }

            // Process the checkout completion
            await this.handleCheckoutCompleted(session, log)

            // Count how many purchases were updated
            const metadata = session.metadata || {}
            const purchaseType = metadata.type
            
            let purchasesUpdated = 0
            let flowsCreated = 0

            if (purchaseType === 'template_cart_checkout') {
                const purchaseIdsStr = metadata.purchaseIds as string
                if (purchaseIdsStr) {
                    const purchaseIds = purchaseIdsStr.split(',').filter(id => id.trim())
                    purchasesUpdated = purchaseIds.length
                    
                    // Count flows created
                    for (const purchaseId of purchaseIds) {
                        const purchase = await templatePurchaseRepo().findOne({
                            where: { id: purchaseId, buyerUserId: userId, buyerPlatformId: platformId },
                        })
                        if (purchase && purchase.buyerProjectId) {
                            flowsCreated++
                        }
                    }
                }
            } else if (purchaseType === 'template_purchase') {
                const purchaseId = metadata.purchaseId as string
                if (purchaseId) {
                    const purchase = await templatePurchaseRepo().findOne({
                        where: { id: purchaseId, buyerUserId: userId, buyerPlatformId: platformId },
                    })
                    if (purchase) {
                        purchasesUpdated = 1
                        if (purchase.buyerProjectId) {
                            flowsCreated = 1
                        }
                    }
                }
            }

            log.info({ sessionId, purchasesUpdated, flowsCreated }, 'Successfully synced purchase from checkout session')

            return { success: true, purchasesUpdated, flowsCreated }
        } catch (error) {
            log.error({ error, sessionId }, 'Failed to sync purchase from checkout session')
            throw error
        }
    },

    /**
     * Checkout multiple templates from cart
     */
    async checkoutCart(
        userId: string,
        platformId: string,
        items: Array<{ templateId: string; projectId: string }>,
        log: FastifyBaseLogger,
    ): Promise<{
        purchaseIds: string[]
        flowIds: string[]
        checkoutUrl: string | null
        status: 'COMPLETED' | 'PENDING_PAYMENT'
        freeProcessed: number
        rentProcessed: number
        sellProcessed: number
    }> {
        const purchaseIds: string[] = []
        const flowIds: string[] = []
        let freeProcessed = 0
        let rentProcessed = 0
        let sellProcessed = 0

        // Get all templates
        const templates = await Promise.all(
            items.map(item => customFlowTemplateService.getById(item.templateId, log))
        )

        // Separate items by monetization type
        const freeItems: Array<{ template: CustomFlowTemplateResponse; projectId: string }> = []
        const rentItems: Array<{ template: CustomFlowTemplateResponse; projectId: string }> = []
        const sellItems: Array<{ template: CustomFlowTemplateResponse; projectId: string }> = []

        templates.forEach((template, index) => {
            const item = { template, projectId: items[index].projectId }
            if (template.monetizationType === 'FREE' || !template.monetizationType) {
                freeItems.push(item)
            } else if (template.monetizationType === 'RENT') {
                rentItems.push(item)
            } else if (template.monetizationType === 'SELL') {
                sellItems.push(item)
            }
        })

        // Process FREE templates immediately
        for (const item of freeItems) {
            const purchase = await templatePurchaseRepo().save({
                id: apId(),
                templateId: item.template.id,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                buyerProjectId: item.projectId,
                monetizationType: 'FREE',
                purchasePrice: null,
                stripePaymentIntentId: null,
                stripeSubscriptionId: null,
                status: 'COMPLETED',
                expiresAt: null,
            })
            log.info({ 
                purchaseId: purchase.id, 
                templateId: item.template.id, 
                projectId: item.projectId,
                userId,
                platformId,
                status: purchase.status
            }, 'Created FREE template purchase (COMPLETED)')
            purchaseIds.push(purchase.id)

            const flow = await this.loadTemplateIntoProject(
                item.template.id,
                item.projectId,
                userId,
                platformId,
                log,
            )
            flowIds.push(flow.id)
            freeProcessed++
        }

        // Process RENT templates immediately
        for (const item of rentItems) {
            const purchase = await templatePurchaseRepo().save({
                id: apId(),
                templateId: item.template.id,
                buyerUserId: userId,
                buyerPlatformId: platformId,
                buyerProjectId: item.projectId,
                monetizationType: 'RENT',
                purchasePrice: null,
                stripePaymentIntentId: null,
                stripeSubscriptionId: null,
                status: 'COMPLETED',
                expiresAt: null,
            })
            purchaseIds.push(purchase.id)

            const flow = await this.loadTemplateIntoProject(
                item.template.id,
                item.projectId,
                userId,
                platformId,
                log,
            )
            flowIds.push(flow.id)
            rentProcessed++
        }

        // Handle SELL templates - create single Stripe checkout session
        let checkoutUrl: string | null = null
        if (sellItems.length > 0) {
            const stripe = getStripeInstance()
            if (!stripe) {
                throw new ActivepiecesError({
                    code: ErrorCode.SYSTEM_PROP_INVALID,
                    params: { prop: 'STRIPE_SECRET_KEY' },
                })
            }

            // Create purchase records for all SELL items (PENDING status)
            const sellPurchaseIds: string[] = []
            for (const item of sellItems) {
                if (!item.template.oneTimePurchasePrice || item.template.oneTimePurchasePrice <= 0) {
                    log.warn({ templateId: item.template.id }, 'Template has invalid purchase price, skipping')
                    continue
                }

                const purchase = await templatePurchaseRepo().save({
                    id: apId(),
                    templateId: item.template.id,
                    buyerUserId: userId,
                    buyerPlatformId: platformId,
                    buyerProjectId: item.projectId,
                    monetizationType: 'SELL',
                    purchasePrice: item.template.oneTimePurchasePrice,
                    stripePaymentIntentId: null,
                    stripeSubscriptionId: null,
                    status: 'PENDING',
                    expiresAt: null,
                })
                log.info({ 
                    purchaseId: purchase.id, 
                    templateId: item.template.id, 
                    projectId: item.projectId,
                    price: item.template.oneTimePurchasePrice,
                    status: purchase.status
                }, 'Created PENDING purchase record for SELL template')
                purchaseIds.push(purchase.id)
                sellPurchaseIds.push(purchase.id)
                sellProcessed++
            }

            // Create Stripe checkout session with all SELL items
            const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = sellItems
                .filter(item => item.template.oneTimePurchasePrice && item.template.oneTimePurchasePrice > 0)
                .map(item => ({
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: item.template.name,
                            description: item.template.description || 'Template purchase',
                        },
                        unit_amount: Math.round(item.template.oneTimePurchasePrice! * 100), // Convert to cents
                    },
                    quantity: 1,
                }))

            const checkoutMetadata = {
                purchaseIds: sellPurchaseIds.join(','),
                userId,
                platformId,
                type: 'template_cart_checkout',
            }
            
            log.info({ 
                purchaseIds: sellPurchaseIds,
                userId,
                platformId,
                metadata: checkoutMetadata,
                frontendUrl: getFrontendUrl(),
                sellItemsCount: sellItems.length
            }, 'Creating Stripe checkout session for SELL templates')
            
            const checkoutSession = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items: lineItems,
                mode: 'payment',
                success_url: `${getFrontendUrl()}/marketplace?purchaseStatus=success&purchaseIds=${purchaseIds.join(',')}&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${getFrontendUrl()}/marketplace?canceled=true`,
                metadata: checkoutMetadata,
            })
            
            log.info({ 
                sessionId: checkoutSession.id,
                url: checkoutSession.url,
                metadata: checkoutSession.metadata,
                paymentStatus: checkoutSession.payment_status
            }, 'Stripe checkout session created')

            // Update all purchase records with checkout session ID
            for (const purchaseId of sellPurchaseIds) {
                await templatePurchaseRepo().update(
                    { id: purchaseId },
                    { stripePaymentIntentId: checkoutSession.id },
                )
                log.info({ purchaseId, sessionId: checkoutSession.id }, 'Updated purchase with checkout session ID')
            }

            checkoutUrl = checkoutSession.url
        }

        return {
            purchaseIds,
            flowIds,
            checkoutUrl,
            status: sellItems.length > 0 ? 'PENDING_PAYMENT' : 'COMPLETED',
            freeProcessed,
            rentProcessed,
            sellProcessed,
        }
    },

    /**
     * Handle Stripe checkout completion webhook
     */
    async handleCheckoutCompleted(
        session: Stripe.Checkout.Session,
        log: FastifyBaseLogger,
    ): Promise<void> {
        log.info({ 
            sessionId: session.id,
            paymentStatus: session.payment_status,
            paymentIntent: session.payment_intent,
            metadata: session.metadata 
        }, 'handleCheckoutCompleted called')
        
        const metadata = session.metadata || {}
        const purchaseType = metadata.type
        
        log.info({ purchaseType, sessionId: session.id, metadata }, 'Processing checkout completion')

        if (purchaseType === 'template_cart_checkout') {
            // Handle cart checkout - multiple purchases
            const purchaseIdsStr = metadata.purchaseIds as string
            if (!purchaseIdsStr) {
                log.warn({ sessionId: session.id }, 'Cart checkout webhook missing purchaseIds')
                return
            }

            const purchaseIds = purchaseIdsStr.split(',').filter(id => id.trim())
            log.info({ purchaseIds, sessionId: session.id, purchaseIdsCount: purchaseIds.length }, 'Processing cart checkout completion')

            // Update all purchase records to COMPLETED
            for (const purchaseId of purchaseIds) {
                log.info({ purchaseId }, 'Processing purchase record')
                
                const purchase = await templatePurchaseRepo().findOne({
                    where: { id: purchaseId },
                })

                if (!purchase) {
                    log.error({ purchaseId }, 'Purchase not found for cart checkout')
                    continue
                }

                log.info({ 
                    purchaseId, 
                    currentStatus: purchase.status,
                    templateId: purchase.templateId,
                    projectId: purchase.buyerProjectId
                }, 'Found purchase record, updating to COMPLETED')

                // Update status to COMPLETED
                await templatePurchaseRepo().update(
                    { id: purchaseId },
                    {
                        status: 'COMPLETED',
                        stripePaymentIntentId: session.payment_intent as string || session.id,
                    },
                )

                log.info({ purchaseId }, 'Purchase status updated to COMPLETED')

                // Load template into project as flow
                if (purchase.buyerProjectId && purchase.templateId) {
                    try {
                        log.info({ 
                            purchaseId, 
                            templateId: purchase.templateId, 
                            projectId: purchase.buyerProjectId,
                            userId: purchase.buyerUserId,
                            platformId: purchase.buyerPlatformId
                        }, 'Loading template into project')
                        
                        await this.loadTemplateIntoProject(
                            purchase.templateId,
                            purchase.buyerProjectId,
                            purchase.buyerUserId,
                            purchase.buyerPlatformId,
                            log,
                        )
                        log.info({ purchaseId, templateId: purchase.templateId }, 'Template loaded into project after payment')
                    } catch (error) {
                        log.error({ 
                            error, 
                            purchaseId, 
                            templateId: purchase.templateId,
                            errorMessage: error instanceof Error ? error.message : String(error),
                            errorStack: error instanceof Error ? error.stack : undefined
                        }, 'Failed to load template into project')
                    }
                } else {
                    log.warn({ 
                        purchaseId, 
                        hasProjectId: !!purchase.buyerProjectId,
                        hasTemplateId: !!purchase.templateId
                    }, 'Cannot load template - missing projectId or templateId')
                }
            }
        } else if (purchaseType === 'template_purchase') {
            // Handle single template purchase
            const purchaseId = metadata.purchaseId as string
            if (!purchaseId) {
                log.warn({ sessionId: session.id }, 'Template purchase webhook missing purchaseId')
                return
            }

            log.info({ purchaseId, sessionId: session.id }, 'Processing single template purchase completion')

            const purchase = await templatePurchaseRepo().findOne({
                where: { id: purchaseId },
            })

            if (!purchase) {
                log.warn({ purchaseId }, 'Purchase not found')
                return
            }

            // Update status to COMPLETED
            await templatePurchaseRepo().update(
                { id: purchaseId },
                {
                    status: 'COMPLETED',
                    stripePaymentIntentId: session.payment_intent as string || session.id,
                },
            )

            // Load template into project as flow
            if (purchase.buyerProjectId && purchase.templateId) {
                try {
                    await this.loadTemplateIntoProject(
                        purchase.templateId,
                        purchase.buyerProjectId,
                        purchase.buyerUserId,
                        purchase.buyerPlatformId,
                        log,
                    )
                    log.info({ purchaseId, templateId: purchase.templateId }, 'Template loaded into project after payment')
                } catch (error) {
                    log.error({ error, purchaseId, templateId: purchase.templateId }, 'Failed to load template into project')
                }
            }
        } else {
            log.warn({ purchaseType, sessionId: session.id }, 'Unknown purchase type in webhook')
        }
    },
})

