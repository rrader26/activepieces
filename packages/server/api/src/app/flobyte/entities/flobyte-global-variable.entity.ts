import { EntitySchema } from 'typeorm'
import { apId } from '@activepieces/shared'

export interface FlobyteGlobalVariable {
    id: string
    projectId: string
    name: string
    value: string
    type: 'string' | 'number' | 'boolean' | 'json'
    description?: string
    created: Date
    updated: Date
}

export const FlobyteGlobalVariableEntity = new EntitySchema<FlobyteGlobalVariable>({
    name: 'flobyte_global_variable',
    columns: {
        id: {
            type: String,
            primary: true,
            default: () => apId(),
        },
        projectId: {
            type: String,
            nullable: false,
        },
        name: {
            type: String,
            nullable: false,
        },
        value: {
            type: 'text',
            nullable: false,
        },
        type: {
            type: String,
            nullable: false,
            default: 'string',
        },
        description: {
            type: String,
            nullable: true,
        },
        created: {
            type: Date,
            createDate: true,
        },
        updated: {
            type: Date,
            updateDate: true,
        },
    },
    indices: [
        {
            columns: ['projectId'],
        },
        {
            columns: ['projectId', 'name'],
            unique: true,
        },
    ],
})

