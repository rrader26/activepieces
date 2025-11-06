import { EntitySchema } from 'typeorm'
import { BaseColumnSchemaPart } from '../../database/database-common'

export interface TemplateCategorySchema {
    id: string
    created: Date
    updated: Date
    name: string
    description?: string | null
    isActive: boolean
    platformId?: string | null // null means global/system-wide category
}

export const TemplateCategoryEntity = new EntitySchema<TemplateCategorySchema>({
    name: 'template_category',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        description: {
            type: String,
            nullable: true,
        },
        isActive: {
            type: Boolean,
            nullable: false,
            default: true,
        },
        platformId: {
            type: String,
            nullable: true,
        },
    },
    indices: [
        {
            name: 'idx_template_category_name',
            columns: ['name'],
        },
        {
            name: 'idx_template_category_platform_id',
            columns: ['platformId'],
        },
        {
            name: 'idx_template_category_is_active',
            columns: ['isActive'],
        },
    ],
})

