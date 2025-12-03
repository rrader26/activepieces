import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository } from 'typeorm'
import { FlobyteFlow, FlobyteFlowEntity } from '../entities/flobyte-flow.entity'
import { apId } from '@activepieces/shared'

export class FlobyteFlowService {
    private repository: Repository<FlobyteFlow>
    private logger: FastifyBaseLogger

    constructor(appDataSource: DataSource, logger: FastifyBaseLogger) {
        this.repository = appDataSource.getRepository(FlobyteFlowEntity)
        this.logger = logger
    }

    /**
     * Create a new Flobyte flow
     */
    async create(params: {
        name: string
        projectId: string
        flowData: string
        type?: 'CHATFLOW' | 'AGENTFLOW' | 'MULTIAGENT' | 'ASSISTANT'
    }): Promise<FlobyteFlow> {
        const flow: FlobyteFlow = {
            id: apId(),
            name: params.name,
            projectId: params.projectId,
            flowData: params.flowData,
            type: (params.type || 'CHATFLOW') as 'CHATFLOW' | 'AGENTFLOW' | 'MULTIAGENT' | 'ASSISTANT',
            deployed: false,
            isPublic: false,
            created: new Date(),
            updated: new Date(),
        }

        const saved = await this.repository.save(flow)
        this.logger.info(`[Flobyte] Created flow ${saved.id}`)
        return saved
    }

    /**
     * Get flow by ID
     */
    async getById(id: string, projectId: string): Promise<FlobyteFlow | null> {
        return await this.repository.findOne({
            where: {
                id,
                projectId,
            },
        })
    }

    /**
     * List flows for a project
     */
    async list(projectId: string): Promise<FlobyteFlow[]> {
        return await this.repository.find({
            where: {
                projectId,
            },
            order: {
                updated: 'DESC',
            },
        })
    }

    /**
     * Update flow
     */
    async update(id: string, projectId: string, updates: Partial<FlobyteFlow>): Promise<FlobyteFlow> {
        const flow = await this.getById(id, projectId)
        if (!flow) {
            throw new Error(`Flow ${id} not found`)
        }

        Object.assign(flow, updates)
        flow.updated = new Date()

        const saved = await this.repository.save(flow)
        this.logger.info(`[Flobyte] Updated flow ${saved.id}`)
        return saved
    }

    /**
     * Delete flow
     */
    async delete(id: string, projectId: string): Promise<void> {
        const result = await this.repository.delete({
            id,
            projectId,
        })

        if (result.affected === 0) {
            throw new Error(`Flow ${id} not found`)
        }

        this.logger.info(`[Flobyte] Deleted flow ${id}`)
    }
}

