/**
 * Collection Definition Entity
 * 
 * Stores collection definitions in the database.
 */

import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export interface CollectionDefinition {
    id: string
    name: string
    label?: string
    description?: string
    platformId: string // Platform ID for scoping collections
    applicationId?: string // Optional: Application ID for grouping collections within a platform
    options: Record<string, any> // CollectionOptions without fields
    created: Date
    updated: Date
}

export const CollectionDefinitionEntity = new EntitySchema<CollectionDefinition>({
    name: 'collection_definition',
    columns: {
        ...BaseColumnSchemaPart,
        name: {
            type: String,
            nullable: false,
        },
        platformId: {
            ...ApIdSchema,
            nullable: false,
        },
        applicationId: {
            ...ApIdSchema,
            nullable: true,
        },
        label: {
            type: String,
            nullable: true,
        },
        description: {
            type: String,
            nullable: true,
        },
        options: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
            default: {},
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
            columns: ['platformId', 'name'],
            unique: true,
        },
        {
            columns: ['platformId'],
        },
    ],
})

