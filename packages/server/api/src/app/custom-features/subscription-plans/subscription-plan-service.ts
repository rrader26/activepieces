import { AppSystemProp } from '@activepieces/server-shared'
import { assertNotNullOrUndefined, apId } from '@activepieces/shared'
import Stripe from 'stripe'
import { FastifyBaseLogger } from 'fastify'
import { repoFactory } from '../../core/db/repo-factory'
import { SubscriptionPlanEntity, SubscriptionPlanSchema, SubscriptionPlanFeatures } from './subscription-plan-entity'
import { system } from '../../helper/system/system'

export interface CreateSubscriptionPlanRequest {
    name: string
    description?: string
    isActive?: boolean
    isDefault?: boolean
    monthlyPrice: number // in cents
    annualPrice: number // in cents
    features: SubscriptionPlanFeatures
    displayOrder?: number
    trialDays?: number
}

export interface UpdateSubscriptionPlanRequest extends Partial<CreateSubscriptionPlanRequest> {
    id: string
    stripeMonthlyPriceId?: string
    stripeAnnualPriceId?: string
}

const subscriptionPlanRepo = repoFactory(SubscriptionPlanEntity)

export class SubscriptionPlanService {
    private getStripe(): Stripe | undefined {
        const stripeSecret = system.get(AppSystemProp.STRIPE_SECRET_KEY)
        if (!stripeSecret) {
            return undefined
        }
        return new Stripe(stripeSecret, {
            apiVersion: '2025-05-28.basil',
        })
    }

    async create(request: CreateSubscriptionPlanRequest): Promise<SubscriptionPlanSchema> {
        const repo = subscriptionPlanRepo()
        
        // If this is set as default, unset other defaults
        if (request.isDefault) {
            await repo.update({ isDefault: true }, { isDefault: false })
        }

        // Create Stripe product and prices
        let stripeProductId: string | undefined
        let stripeMonthlyPriceId: string | undefined
        let stripeAnnualPriceId: string | undefined

        const stripe = this.getStripe()
        if (stripe) {
            try {
                // Create Stripe product
                const product = await stripe.products.create({
                    name: request.name,
                    description: request.description || undefined,
                })
                stripeProductId = product.id

                // Create monthly price if > 0
                if (request.monthlyPrice > 0) {
                    const monthlyPrice = await stripe.prices.create({
                        product: product.id,
                        unit_amount: request.monthlyPrice,
                        currency: 'usd',
                        recurring: {
                            interval: 'month',
                        },
                    })
                    stripeMonthlyPriceId = monthlyPrice.id
                }

                // Create annual price if > 0
                if (request.annualPrice > 0) {
                    const annualPrice = await stripe.prices.create({
                        product: product.id,
                        unit_amount: request.annualPrice,
                        currency: 'usd',
                        recurring: {
                            interval: 'year',
                        },
                    })
                    stripeAnnualPriceId = annualPrice.id
                }
            } catch (error) {
                // Log error but continue - plan can be created without Stripe if needed
                console.error('Failed to create Stripe product/prices:', error)
            }
        }

        const plan = repo.create({
            id: apId(),
            ...request,
            stripeProductId,
            stripeMonthlyPriceId,
            stripeAnnualPriceId,
            isActive: request.isActive ?? true,
            isDefault: request.isDefault ?? false,
            features: request.features || {},
        })

        return await repo.save(plan)
    }

    async update(request: UpdateSubscriptionPlanRequest): Promise<SubscriptionPlanSchema> {
        const repo = subscriptionPlanRepo()
        const plan = await repo.findOne({ where: { id: request.id } })
        
        if (!plan) {
            throw new Error(`Subscription plan with id ${request.id} not found`)
        }

        // If setting as default, unset other defaults
        if (request.isDefault && !plan.isDefault) {
            await repo.update({ isDefault: true }, { isDefault: false })
        }

        // Update Stripe product if name/description changed
        const stripe = this.getStripe()
        if (stripe && plan.stripeProductId && (request.name || request.description !== undefined)) {
            try {
                await stripe.products.update(plan.stripeProductId, {
                    name: request.name ?? plan.name,
                    description: request.description ?? plan.description ?? undefined,
                    active: request.isActive ?? plan.isActive,
                })
            } catch (error) {
                console.error('Failed to update Stripe product:', error)
            }
        }

        // Update prices if they changed
        if (stripe && plan.stripeProductId) {
            try {
                // Archive old prices and create new ones if prices changed
                if (request.monthlyPrice !== undefined && request.monthlyPrice !== plan.monthlyPrice) {
                    if (plan.stripeMonthlyPriceId) {
                        await stripe.prices.update(plan.stripeMonthlyPriceId, { active: false })
                    }
                    if (request.monthlyPrice > 0) {
                        const monthlyPrice = await stripe.prices.create({
                            product: plan.stripeProductId,
                            unit_amount: request.monthlyPrice,
                            currency: 'usd',
                            recurring: { interval: 'month' },
                        })
                        request.stripeMonthlyPriceId = monthlyPrice.id
                    } else {
                        request.stripeMonthlyPriceId = undefined
                    }
                }

                if (request.annualPrice !== undefined && request.annualPrice !== plan.annualPrice) {
                    if (plan.stripeAnnualPriceId) {
                        await stripe.prices.update(plan.stripeAnnualPriceId, { active: false })
                    }
                    if (request.annualPrice > 0) {
                        const annualPrice = await stripe.prices.create({
                            product: plan.stripeProductId,
                            unit_amount: request.annualPrice,
                            currency: 'usd',
                            recurring: { interval: 'year' },
                        })
                        request.stripeAnnualPriceId = annualPrice.id
                    } else {
                        request.stripeAnnualPriceId = undefined
                    }
                }
            } catch (error) {
                console.error('Failed to update Stripe prices:', error)
            }
        }

        // Update plan
        Object.assign(plan, {
            name: request.name ?? plan.name,
            description: request.description ?? plan.description,
            isActive: request.isActive ?? plan.isActive,
            isDefault: request.isDefault ?? plan.isDefault,
            monthlyPrice: request.monthlyPrice ?? plan.monthlyPrice,
            annualPrice: request.annualPrice ?? plan.annualPrice,
            features: request.features ?? plan.features,
            displayOrder: request.displayOrder ?? plan.displayOrder,
            trialDays: request.trialDays ?? plan.trialDays,
            stripeMonthlyPriceId: request.stripeMonthlyPriceId ?? plan.stripeMonthlyPriceId,
            stripeAnnualPriceId: request.stripeAnnualPriceId ?? plan.stripeAnnualPriceId,
        })

        return await repo.save(plan)
    }

    async delete(id: string): Promise<void> {
        const repo = subscriptionPlanRepo()
        const plan = await repo.findOne({ where: { id } })
        
        if (!plan) {
            throw new Error(`Subscription plan with id ${id} not found`)
        }

        // Archive Stripe product
        const stripe = this.getStripe()
        if (stripe && plan.stripeProductId) {
            try {
                await stripe.products.update(plan.stripeProductId, { active: false })
                
                // Archive prices
                if (plan.stripeMonthlyPriceId) {
                    await stripe.prices.update(plan.stripeMonthlyPriceId, { active: false })
                }
                if (plan.stripeAnnualPriceId) {
                    await stripe.prices.update(plan.stripeAnnualPriceId, { active: false })
                }
            } catch (error) {
                console.error('Failed to archive Stripe product:', error)
            }
        }

        // Soft delete by setting inactive
        plan.isActive = false
        await repo.save(plan)
    }

    async getById(id: string): Promise<SubscriptionPlanSchema | null> {
        const repo = subscriptionPlanRepo()
        return await repo.findOne({ where: { id } })
    }

    async getAll(): Promise<SubscriptionPlanSchema[]> {
        const repo = subscriptionPlanRepo()
        try {
            return await repo.find({
                order: {
                    displayOrder: 'ASC',
                    created: 'ASC',
                },
            })
        } catch (error) {
            // If table doesn't exist yet (migration not run), return empty array
            if (error instanceof Error && error.message.includes('does not exist')) {
                return []
            }
            throw error
        }
    }

    async getActive(): Promise<SubscriptionPlanSchema[]> {
        const repo = subscriptionPlanRepo()
        try {
            return await repo.find({
                where: { isActive: true },
                order: {
                    displayOrder: 'ASC',
                    created: 'ASC',
                },
            })
        } catch (error) {
            // If table doesn't exist yet (migration not run), return empty array
            if (error instanceof Error && error.message.includes('does not exist')) {
                return []
            }
            throw error
        }
    }

    async getDefault(): Promise<SubscriptionPlanSchema | null> {
        const repo = subscriptionPlanRepo()
        return await repo.findOne({ where: { isDefault: true, isActive: true } })
    }
}

export const subscriptionPlanService = new SubscriptionPlanService()

