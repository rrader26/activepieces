import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart } from '../../database/database-common'

export interface TemplateExecutionSchema {
    id: string
    created: Date
    updated: Date
    templateId: string
    purchaseId: string // Reference to template_purchase
    flowId: string // The flow created from the template
    flowRunId: string // The specific flow run
    buyerUserId: string
    buyerPlatformId: string
    buyerProjectId: string
    runStatus: 'SUCCESS' | 'FAILED' | 'CANCELLED' // Only successful runs are charged
    costPerExecution: number // Snapshot of cost at time of execution
    charged: boolean // Whether this execution has been charged
    stripeChargeId: string | null // Stripe charge ID if billed
    chargedAt: Date | null // When the charge was processed
}

export const TemplateExecutionEntity = new EntitySchema<TemplateExecutionSchema>({
    name: 'template_execution',
    columns: {
        ...BaseColumnSchemaPart,
        templateId: {
            type: String,
            nullable: false,
        },
        purchaseId: {
            type: String,
            nullable: false,
        },
        flowId: {
            type: String,
            nullable: false,
        },
        flowRunId: {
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
            nullable: false,
        },
        runStatus: {
            type: String,
            nullable: false,
        },
        costPerExecution: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: false,
        },
        charged: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        stripeChargeId: {
            type: String,
            nullable: true,
        },
        chargedAt: {
            type: Date,
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_template_execution_template_id',
            columns: ['templateId'],
        },
        {
            name: 'idx_template_execution_purchase_id',
            columns: ['purchaseId'],
        },
        {
            name: 'idx_template_execution_flow_run_id',
            columns: ['flowRunId'],
            unique: true, // One execution record per flow run
        },
        {
            name: 'idx_template_execution_charged',
            columns: ['charged'],
        },
    ],
})

