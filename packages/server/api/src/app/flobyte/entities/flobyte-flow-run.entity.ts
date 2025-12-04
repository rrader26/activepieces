import { EntitySchema } from 'typeorm'
import { apId } from '@activepieces/shared'
import {
    ApIdSchema,
    BaseColumnSchemaPart,
    JSONB_COLUMN_TYPE,
    TIMESTAMP_COLUMN_TYPE,
} from '../../database/database-common'

export enum FlobyteFlowRunStatus {
    RUNNING = 'RUNNING',
    SUCCEEDED = 'SUCCEEDED',
    FAILED = 'FAILED',
    TIMEOUT = 'TIMEOUT',
    INTERNAL_ERROR = 'INTERNAL_ERROR',
    QUEUED = 'QUEUED',
}

export interface FlobyteFlowRun {
    id: string
    projectId: string
    flowId: string
    status: FlobyteFlowRunStatus
    duration?: number
    startTime: Date
    finishTime?: Date
    error?: string
    failedNodeId?: string
    failedNodeName?: string
    result?: string // JSON string of execution result
    executionData?: string // JSON string of node execution data
    chatId?: string
    incomingInput?: string // JSON string of input
    created: Date
    updated: Date
}

export const FlobyteFlowRunEntity = new EntitySchema<FlobyteFlowRun>({
    name: 'flobyte_flow_run',
    columns: {
        id: {
            type: String,
            primary: true,
            default: () => apId(),
        },
        projectId: {
            ...ApIdSchema,
        },
        flowId: {
            ...ApIdSchema,
        },
        status: {
            type: String,
            nullable: false,
        },
        duration: {
            type: Number,
            nullable: true,
        },
        startTime: {
            type: TIMESTAMP_COLUMN_TYPE,
            nullable: false,
        },
        finishTime: {
            type: TIMESTAMP_COLUMN_TYPE,
            nullable: true,
        },
        error: {
            type: 'text',
            nullable: true,
        },
        failedNodeId: {
            type: String,
            nullable: true,
        },
        failedNodeName: {
            type: String,
            nullable: true,
        },
        result: {
            type: 'text',
            nullable: true,
        },
        executionData: {
            type: 'text',
            nullable: true,
        },
        chatId: {
            type: String,
            nullable: true,
        },
        incomingInput: {
            type: 'text',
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
            columns: ['projectId', 'flowId'],
        },
        {
            columns: ['startTime'],
        },
        {
            columns: ['status'],
        },
    ],
})

