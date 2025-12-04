import { EntitySchema } from 'typeorm'
import { apId } from '@activepieces/shared'

export interface FlobyteFlowVariable {
    id: string
    flowId: string
    projectId: string
    name: string
    value: string
    type: 'string' | 'number' | 'boolean' | 'json'
    description?: string
    created: Date
    updated: Date
}

export const FlobyteFlowVariableEntity = new EntitySchema<FlobyteFlowVariable>({
    name: 'flobyte_flow_variable',
    columns: {
        id: {
            type: String,
            primary: true,
            default: () => apId(),
        },
        flowId: {
            type: String,
            nullable: false,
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
            columns: ['flowId'],
        },
        {
            columns: ['projectId'],
        },
        {
            columns: ['flowId', 'name'],
            unique: true,
        },
    ],
})

