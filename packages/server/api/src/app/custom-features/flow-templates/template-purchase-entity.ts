import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart } from '../../database/database-common'

export interface TemplatePurchaseSchema {
    id: string
    created: Date
    updated: Date
    templateId: string
    buyerUserId: string
    buyerPlatformId: string
    buyerProjectId: string | null
    monetizationType: 'FREE' | 'RENT' | 'SELL'
    purchasePrice: number | null // For SELL type
    stripePaymentIntentId: string | null // Stripe payment ID for one-time purchases
    stripeSubscriptionId: string | null // For recurring rentals (if needed)
    status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
    expiresAt: Date | null // For rental templates (optional expiration)
}

export const TemplatePurchaseEntity = new EntitySchema<TemplatePurchaseSchema>({
    name: 'template_purchase',
    columns: {
        ...BaseColumnSchemaPart,
        templateId: {
            type: String,
            nullable: false,
        },
        buyerUserId: {
            type: String,
            nullable: false,
        },
        buyerPlatformId: {
            type: String,
            nullable: false,
        },
        buyerProjectId: {
            type: String,
            nullable: true,
        },
        monetizationType: {
            type: String,
            nullable: false,
        },
        purchasePrice: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: true,
        },
        stripePaymentIntentId: {
            type: String,
            nullable: true,
        },
        stripeSubscriptionId: {
            type: String,
            nullable: true,
        },
        status: {
            type: String,
            nullable: false,
            default: 'PENDING',
        },
        expiresAt: {
            type: Date,
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_template_purchase_template_id',
            columns: ['templateId'],
        },
        {
            name: 'idx_template_purchase_buyer_user_id',
            columns: ['buyerUserId'],
        },
        {
            name: 'idx_template_purchase_buyer_platform_id',
            columns: ['buyerPlatformId'],
        },
        {
            name: 'idx_template_purchase_status',
            columns: ['status'],
        },
    ],
})

