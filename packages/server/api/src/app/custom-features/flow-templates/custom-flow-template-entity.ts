import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
} from '../../database/database-common'
import { FlowTemplate, FlowVersionTemplate } from '@activepieces/shared'

export interface CustomFlowTemplateSchema {
    id: string
    created: Date
    updated: Date
    name: string
    description: string
    type: 'PLATFORM' | 'PROJECT'
    template: FlowVersionTemplate
    tags: string[]
    pieces: string[]
    blogUrl?: string | null
    platformId: string
    projectId?: string | null
    userId?: string | null
    metadata?: Record<string, unknown> | null
    // Marketplace fields
    isPublic: boolean
    monetizationType: 'FREE' | 'RENT' | 'SELL' | null
    costPerExecution: number | null
    oneTimePurchasePrice: number | null
    category?: string | null
}

export const CustomFlowTemplateEntity = new EntitySchema<CustomFlowTemplateSchema>({
    name: 'custom_flow_template',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        description: {
            type: String,
            nullable: false,
            default: '',
        },
        type: {
            type: String,
            nullable: false,
        },
        template: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
        },
        tags: {
            type: String,
            array: true,
            nullable: false,
            default: [],
        },
        pieces: {
            type: String,
            array: true,
            nullable: false,
            default: [],
        },
        blogUrl: {
            type: String,
            nullable: true,
        },
        platformId: {
            type: String,
            nullable: false,
        },
        projectId: {
            type: String,
            nullable: true,
        },
        userId: {
            type: String,
            nullable: true,
        },
        metadata: {
            type: JSONB_COLUMN_TYPE,
            nullable: true,
        },
        isPublic: {
            type: Boolean,
            nullable: false,
            default: false,
        },
        monetizationType: {
            type: String,
            nullable: true,
        },
        costPerExecution: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: true,
        },
        oneTimePurchasePrice: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: true,
        },
        category: {
            type: String,
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_custom_flow_template_platform_id',
            columns: ['platformId'],
        },
        {
            name: 'idx_custom_flow_template_tags',
            columns: ['tags'],
        },
        {
            name: 'idx_custom_flow_template_pieces',
            columns: ['pieces'],
        },
        {
            name: 'idx_custom_flow_template_category',
            columns: ['category'],
        },
    ],
})

