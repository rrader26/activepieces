/**
 * Flow Page Data Entity
 * 
 * Stores flow output data that can be consumed by pages.
 * Flows can push data to this entity via webhook, and pages can pull data from it.
 */

import { EntitySchema } from 'typeorm'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export interface FlowPageData {
    id: string
    pageId?: string // Optional: specific page to send data to
    flowId: string // Flow that generated this data
    flowRunId?: string // Flow run ID for tracking
    projectId: string // Project ID for scoping
    platformId: string // Platform ID for scoping
    data: Record<string, any> // Flow output data
    metadata?: Record<string, any> // Additional metadata (tags, filters, etc.)
    createdAt: Date // When data was created
    expiresAt?: Date // Optional expiration date
}

export const FlowPageDataEntity = new EntitySchema<FlowPageData>({
    name: 'flow_page_data',
    columns: {
        ...BaseColumnSchemaPart,
        pageId: {
            ...ApIdSchema,
            nullable: true,
        },
        flowId: {
            ...ApIdSchema,
            nullable: false,
        },
        flowRunId: {
            ...ApIdSchema,
            nullable: true,
        },
        projectId: {
            ...ApIdSchema,
            nullable: false,
        },
        platformId: {
            ...ApIdSchema,
            nullable: false,
        },
        data: {
            type: JSONB_COLUMN_TYPE,
            nullable: false,
        },
        metadata: {
            type: JSONB_COLUMN_TYPE,
            nullable: true,
        },
        createdAt: {
            name: 'createdAt',
            type: TIMESTAMP_COLUMN_TYPE,
            createDate: true,
        },
        expiresAt: {
            type: TIMESTAMP_COLUMN_TYPE,
            nullable: true,
        },
    },
    indices: [
        {
            columns: ['pageId'],
        },
        {
            columns: ['flowId'],
        },
        {
            columns: ['flowRunId'],
        },
        {
            columns: ['projectId'],
        },
        {
            columns: ['platformId'],
        },
        {
            columns: ['platformId', 'pageId'],
        },
        {
            columns: ['platformId', 'flowId'],
        },
        {
            columns: ['createdAt'],
        },
        {
            columns: ['expiresAt'],
        },
    ],
})

