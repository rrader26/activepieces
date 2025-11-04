import { EntitySchema } from 'typeorm'
import { ARRAY_COLUMN_TYPE, BaseColumnSchemaPart, isPostgres } from '../../database/database-common'

export interface CustomProjectRole {
    id: string
    created: Date
    updated: Date
    name: string
    permissions: string[]
    platformId: string | null
    type: string
}

export const CustomProjectRoleEntity = new EntitySchema<CustomProjectRole>({
    name: 'project_role',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        permissions: {
            type: ARRAY_COLUMN_TYPE,
            array: isPostgres(),
            nullable: false,
        },
        platformId: {
            type: String,
            nullable: true,
        },
        type: {
            type: String,
            nullable: false,
        },
    },
    indices: [
        {
            name: 'idx_custom_project_role_platformId',
            columns: ['platformId'],
        },
        {
            name: 'idx_custom_project_role_name_platform',
            columns: ['name', 'platformId'],
        },
        {
            name: 'idx_custom_project_role_type',
            columns: ['type'],
        },
    ],
})

