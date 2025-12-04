import { EntitySchema } from 'typeorm'
import { apId } from '@activepieces/shared'

export interface FlobyteChatHistory {
    id: string
    flowId: string
    projectId: string
    chatId: string
    role: 'user' | 'assistant' | 'system'
    content: string
    metadata?: string // JSON string for additional data
    created: Date
}

export const FlobyteChatHistoryEntity = new EntitySchema<FlobyteChatHistory>({
    name: 'flobyte_chat_history',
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
        chatId: {
            type: String,
            nullable: false,
        },
        role: {
            type: String,
            nullable: false,
        },
        content: {
            type: 'text',
            nullable: false,
        },
        metadata: {
            type: 'text',
            nullable: true,
        },
        created: {
            type: Date,
            createDate: true,
        },
    },
    indices: [
        {
            columns: ['flowId', 'chatId'],
        },
        {
            columns: ['projectId'],
        },
        {
            columns: ['chatId'],
        },
        {
            columns: ['created'],
        },
    ],
})

