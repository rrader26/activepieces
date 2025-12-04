import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm'
import { FlobyteFlowRun, FlobyteFlowRunEntity, FlobyteFlowRunStatus } from '../entities/flobyte-flow-run.entity'
import { apId } from '@activepieces/shared'

export class FlobyteFlowRunService {
    private repository: Repository<FlobyteFlowRun>
    private logger: FastifyBaseLogger

    constructor(appDataSource: DataSource, logger: FastifyBaseLogger) {
        this.repository = appDataSource.getRepository(FlobyteFlowRunEntity)
        this.logger = logger
    }

    /**
     * Create a new flow run
     */
    async create(params: {
        projectId: string
        flowId: string
        status: FlobyteFlowRunStatus
        chatId?: string
        incomingInput?: any
    }): Promise<FlobyteFlowRun> {
        const run: FlobyteFlowRun = {
            id: apId(),
            projectId: params.projectId,
            flowId: params.flowId,
            status: params.status,
            startTime: new Date(),
            chatId: params.chatId,
            incomingInput: params.incomingInput ? JSON.stringify(params.incomingInput) : undefined,
            created: new Date(),
            updated: new Date(),
        }

        const saved = await this.repository.save(run)
        this.logger.debug(`[Flobyte] Created flow run ${saved.id} for flow ${params.flowId}`)
        return saved
    }

    /**
     * Update flow run status and result
     */
    async update(id: string, updates: {
        status?: FlobyteFlowRunStatus
        duration?: number
        finishTime?: Date
        error?: string
        failedNodeId?: string
        failedNodeName?: string
        result?: any
        executionData?: any
    }): Promise<FlobyteFlowRun> {
        const run = await this.repository.findOne({ where: { id } })
        if (!run) {
            throw new Error(`Flow run ${id} not found`)
        }

        Object.assign(run, {
            ...updates,
            result: updates.result ? JSON.stringify(updates.result) : run.result,
            executionData: updates.executionData ? JSON.stringify(updates.executionData) : run.executionData,
            updated: new Date(),
        })

        const saved = await this.repository.save(run)
        this.logger.debug(`[Flobyte] Updated flow run ${id} status=${updates.status}`)
        return saved
    }

    /**
     * Get flow run by ID
     */
    async getById(id: string, projectId: string): Promise<FlobyteFlowRun | null> {
        return await this.repository.findOne({
            where: {
                id,
                projectId,
            },
        })
    }

    /**
     * List flow runs with pagination
     */
    async list(params: {
        projectId: string
        flowId?: string
        status?: FlobyteFlowRunStatus
        limit?: number
        cursor?: string
    }): Promise<{ data: FlobyteFlowRun[]; nextCursor?: string }> {
        const query = this.repository
            .createQueryBuilder('run')
            .where('run.projectId = :projectId', { projectId: params.projectId })
            .orderBy('run.startTime', 'DESC')

        if (params.flowId) {
            query.andWhere('run.flowId = :flowId', { flowId: params.flowId })
        }

        if (params.status) {
            query.andWhere('run.status = :status', { status: params.status })
        }

        if (params.cursor) {
            query.andWhere('run.startTime < :cursor', { cursor: params.cursor })
        }

        const limit = params.limit || 50
        query.limit(limit + 1) // Fetch one extra to determine if there's a next page

        const runs = await query.getMany()

        let nextCursor: string | undefined
        if (runs.length > limit) {
            const lastRun = runs[limit - 1]
            nextCursor = lastRun.startTime.toISOString()
            runs.pop() // Remove the extra item
        }

        return {
            data: runs,
            nextCursor,
        }
    }

    /**
     * Delete flow run
     */
    async delete(id: string, projectId: string): Promise<void> {
        const result = await this.repository.delete({
            id,
            projectId,
        })

        if (result.affected === 0) {
            throw new Error(`Flow run ${id} not found`)
        }

        this.logger.info(`[Flobyte] Deleted flow run ${id}`)
    }

    /**
     * Get run statistics for a flow
     */
    async getFlowStatistics(flowId: string, projectId: string): Promise<{
        total: number
        succeeded: number
        failed: number
        running: number
        averageDuration?: number
    }> {
        const runs = await this.repository
            .createQueryBuilder('run')
            .where('run.flowId = :flowId', { flowId })
            .andWhere('run.projectId = :projectId', { projectId })
            .getMany()

        const total = runs.length
        const succeeded = runs.filter((r) => r.status === FlobyteFlowRunStatus.SUCCEEDED).length
        const failed = runs.filter((r) => r.status === FlobyteFlowRunStatus.FAILED).length
        const running = runs.filter((r) => r.status === FlobyteFlowRunStatus.RUNNING).length

        const completedRuns = runs.filter((r) => r.duration !== null && r.duration !== undefined)
        const averageDuration = completedRuns.length > 0
            ? completedRuns.reduce((sum, r) => sum + (r.duration || 0), 0) / completedRuns.length
            : undefined

        return {
            total,
            succeeded,
            failed,
            running,
            averageDuration,
        }
    }
}

