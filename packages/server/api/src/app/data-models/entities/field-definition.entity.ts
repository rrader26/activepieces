/**
 * Field Definition Entity
 * 
 * Stores field definitions for collections in the database.
 */

import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export interface FieldDefinition {
    id: string
    collectionName: string
    name: string
    type: string
    options: Record<string, any> // FieldOptions
    sortOrder: number
    created: Date
    updated: Date
}

export const FieldDefinitionEntity = new EntitySchema<FieldDefinition>({
    name: 'field_definition',
    columns: {
        ...BaseColumnSchemaPart,
        collectionName: {
            type: String,
            nullable: false,
        },
        name: {
            type: String,
            nullable: false,
        },
        type: {
            type: String,
            nullable: false,
        },
        options: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: {},
        },
        sortOrder: {
            type: Number,
            nullable: false,
            default: 0,
        },
        created: {
            name: 'created',
            type: TIMESTAMP_COLUMN_TYPE,
            createDate: true,
        },
        updated: {
            name: 'updated',
            type: TIMESTAMP_COLUMN_TYPE,
            updateDate: true,
        },
    },
    indices: [
        {
            columns: ['collectionName', 'name'],
            unique: true,
        },
        {
            columns: ['collectionName', 'sortOrder'],
        },
    ],
})

