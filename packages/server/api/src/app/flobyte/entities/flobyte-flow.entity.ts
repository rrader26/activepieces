import { EntitySchema } from 'typeorm'
import { apId } from '@activepieces/shared'

export enum FlobyteFlowState {
    DRAFT = 'DRAFT',
    PUBLISHED = 'PUBLISHED',
}

export interface FlobyteFlow {
    id: string
    name: string
    projectId: string
    flowData: string // JSON string of React Flow nodes/edges
    activepiecesFlowId?: string // ID of the corresponding Activepieces flow
    state: FlobyteFlowState // DRAFT or PUBLISHED
    publishedVersionId?: string // ID of the published version (if state is PUBLISHED, this should match id)
    deployed?: boolean
    isPublic?: boolean
    chatbotConfig?: string
    apiConfig?: string
    speechToText?: string
    textToSpeech?: string
    followUpPrompts?: string
    category?: string
    type?: 'CHATFLOW' | 'AGENTFLOW' | 'MULTIAGENT' | 'ASSISTANT'
    created: Date
    updated: Date
}

export const FlobyteFlowEntity = new EntitySchema<FlobyteFlow>({
    name: 'flobyte_flow',
    columns: {
        id: {
            type: String,
            primary: true,
            default: () => apId(),
        },
        name: {
            type: String,
            nullable: false,
        },
        projectId: {
            type: String,
            nullable: false,
        },
        flowData: {
            type: 'text',
            nullable: false,
        },
        activepiecesFlowId: {
            type: String,
            nullable: true,
        },
        state: {
            type: String,
            nullable: false,
            default: 'DRAFT',
        },
        publishedVersionId: {
            type: String,
            nullable: true,
        },
        deployed: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        isPublic: {
            type: Boolean,
            nullable: true,
            default: false,
        },
        chatbotConfig: {
            type: 'text',
            nullable: true,
        },
        apiConfig: {
            type: 'text',
            nullable: true,
        },
        speechToText: {
            type: 'text',
            nullable: true,
        },
        textToSpeech: {
            type: 'text',
            nullable: true,
        },
        followUpPrompts: {
            type: 'text',
            nullable: true,
        },
        category: {
            type: String,
            nullable: true,
        },
        type: {
            type: String,
            nullable: true,
            default: 'CHATFLOW',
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
        },
    ],
})

