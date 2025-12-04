import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository } from 'typeorm'
import { FlobyteChatHistory, FlobyteChatHistoryEntity } from '../entities/flobyte-chat-history.entity'
import { apId } from '@activepieces/shared'

export class FlobyteChatHistoryService {
    private repository: Repository<FlobyteChatHistory>
    private logger: FastifyBaseLogger

    constructor(appDataSource: DataSource, logger: FastifyBaseLogger) {
        this.repository = appDataSource.getRepository(FlobyteChatHistoryEntity)
        this.logger = logger
    }

    /**
     * Save a chat message to history
     */
    async saveMessage(params: {
        flowId: string
        projectId: string
        chatId: string
        role: 'user' | 'assistant' | 'system'
        content: string
        metadata?: Record<string, any>
    }): Promise<FlobyteChatHistory> {
        const message: FlobyteChatHistory = {
            id: apId(),
            flowId: params.flowId,
            projectId: params.projectId,
            chatId: params.chatId,
            role: params.role,
            content: params.content,
            metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
            created: new Date(),
        }

        const saved = await this.repository.save(message)
        this.logger.debug(`[Flobyte] Saved chat message ${saved.id} for chat ${params.chatId}`)
        return saved
    }

    /**
     * Get chat history for a specific chat
     */
    async getChatHistory(flowId: string, chatId: string, projectId: string, limit?: number): Promise<FlobyteChatHistory[]> {
        const query = this.repository
            .createQueryBuilder('history')
            .where('history.flowId = :flowId', { flowId })
            .andWhere('history.chatId = :chatId', { chatId })
            .andWhere('history.projectId = :projectId', { projectId })
            .orderBy('history.created', 'ASC')

        if (limit) {
            query.limit(limit)
        }

        return await query.getMany()
    }

    /**
     * Get chat history formatted for LLM (array of {role, content})
     */
    async getChatHistoryForLLM(flowId: string, chatId: string, projectId: string, limit?: number): Promise<Array<{ role: string; content: string }>> {
        const history = await this.getChatHistory(flowId, chatId, projectId, limit)
        return history.map((msg) => ({
            role: msg.role,
            content: msg.content,
        }))
    }

    /**
     * Delete chat history for a specific chat
     */
    async deleteChatHistory(flowId: string, chatId: string, projectId: string): Promise<void> {
        await this.repository.delete({
            flowId,
            chatId,
            projectId,
        })
        this.logger.info(`[Flobyte] Deleted chat history for chat ${chatId}`)
    }

    /**
     * Delete all chat history for a flow
     */
    async deleteFlowChatHistory(flowId: string, projectId: string): Promise<void> {
        await this.repository.delete({
            flowId,
            projectId,
        })
        this.logger.info(`[Flobyte] Deleted all chat history for flow ${flowId}`)
    }

    /**
     * Get all chat IDs for a flow
     */
    async getChatIdsForFlow(flowId: string, projectId: string): Promise<string[]> {
        const results = await this.repository
            .createQueryBuilder('history')
            .select('DISTINCT history.chatId', 'chatId')
            .where('history.flowId = :flowId', { flowId })
            .andWhere('history.projectId = :projectId', { projectId })
            .getRawMany()

        return results.map((r) => r.chatId)
    }
}

