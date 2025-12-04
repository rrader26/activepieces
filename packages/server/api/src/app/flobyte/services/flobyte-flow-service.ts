import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository } from 'typeorm'
import { FlobyteFlow, FlobyteFlowEntity, FlobyteFlowState } from '../entities/flobyte-flow.entity'
import { apId } from '@activepieces/shared'
import { flowService } from '../../flows/flow/flow.service'

export class FlobyteFlowService {
    private repository: Repository<FlobyteFlow>
    private logger: FastifyBaseLogger

    constructor(appDataSource: DataSource, logger: FastifyBaseLogger) {
        this.repository = appDataSource.getRepository(FlobyteFlowEntity)
        this.logger = logger
    }

    /**
     * Create a new Flobyte flow and corresponding Activepieces flow
     */
    async create(params: {
        name: string
        projectId: string
        flowData: string
        type?: 'CHATFLOW' | 'AGENTFLOW' | 'MULTIAGENT' | 'ASSISTANT'
    }): Promise<FlobyteFlow> {
        const flobyteFlowId = apId()
        
        // Create corresponding Activepieces flow
        let activepiecesFlowId: string | undefined
        try {
            const apFlow = await flowService(this.logger).create({
                projectId: params.projectId,
                request: {
                    projectId: params.projectId,
                    displayName: params.name,
                    folderId: undefined,
                    folderName: undefined,
                    metadata: {
                        flobyteFlowId: flobyteFlowId,
                        flobyteType: params.type || 'CHATFLOW',
                        source: 'flobyte',
                    },
                },
            })
            activepiecesFlowId = apFlow.id
            this.logger.info(`[Flobyte] Created Activepieces flow ${activepiecesFlowId} for Flobyte flow ${flobyteFlowId}`)
        } catch (error: any) {
            this.logger.error(error, `[Flobyte] Failed to create Activepieces flow for Flobyte flow ${flobyteFlowId}`)
            // Continue without Activepieces flow - it's not critical
        }

        const flow: FlobyteFlow = {
            id: flobyteFlowId,
            name: params.name,
            projectId: params.projectId,
            flowData: params.flowData,
            activepiecesFlowId,
            state: FlobyteFlowState.DRAFT,
            type: (params.type || 'CHATFLOW') as 'CHATFLOW' | 'AGENTFLOW' | 'MULTIAGENT' | 'ASSISTANT',
            deployed: false,
            isPublic: false,
            created: new Date(),
            updated: new Date(),
        }

        const saved = await this.repository.save(flow)
        this.logger.info(`[Flobyte] Created flow ${saved.id} with Activepieces flow ${activepiecesFlowId || 'none'}`)
        return saved
    }

    /**
     * Get flow by ID
     * If projectId is empty string, allows public access (for public endpoints)
     */
    async getById(id: string, projectId: string): Promise<FlobyteFlow | null> {
        if (projectId === '') {
            // Public access - no projectId filter
            return await this.repository.findOne({
                where: {
                    id,
                },
            })
        }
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
     * Delete flow and corresponding Activepieces flow if it exists
     */
    async delete(id: string, projectId: string): Promise<void> {
        const flow = await this.getById(id, projectId)
        if (!flow) {
            throw new Error(`Flow ${id} not found`)
        }

        // Delete corresponding Activepieces flow if it exists
        if (flow.activepiecesFlowId) {
            try {
                const flowRepo = require('../../flows/flow/flow.repo').flowRepo()
                await flowRepo.delete({ id: flow.activepiecesFlowId, projectId })
                this.logger.info(`[Flobyte] Deleted Activepieces flow ${flow.activepiecesFlowId} for Flobyte flow ${id}`)
            } catch (error: any) {
                this.logger.error(error, `[Flobyte] Failed to delete Activepieces flow ${flow.activepiecesFlowId}`)
                // Continue with Flobyte flow deletion even if Activepieces flow deletion fails
            }
        }

        const result = await this.repository.delete({
            id,
            projectId,
        })

        if (result.affected === 0) {
            throw new Error(`Flow ${id} not found`)
        }

        this.logger.info(`[Flobyte] Deleted flow ${id}`)
    }

    /**
     * Publish a flow (change state to PUBLISHED)
     */
    async publish(id: string, projectId: string): Promise<FlobyteFlow> {
        const flow = await this.getById(id, projectId)
        if (!flow) {
            throw new Error(`Flow ${id} not found`)
        }

        flow.state = FlobyteFlowState.PUBLISHED
        flow.publishedVersionId = id // Current version becomes published
        flow.updated = new Date()

        const saved = await this.repository.save(flow)
        this.logger.info(`[Flobyte] Published flow ${id}`)
        return saved
    }

    /**
     * Unpublish a flow (change state back to DRAFT)
     */
    async unpublish(id: string, projectId: string): Promise<FlobyteFlow> {
        const flow = await this.getById(id, projectId)
        if (!flow) {
            throw new Error(`Flow ${id} not found`)
        }

        flow.state = FlobyteFlowState.DRAFT
        flow.publishedVersionId = undefined
        flow.updated = new Date()

        const saved = await this.repository.save(flow)
        this.logger.info(`[Flobyte] Unpublished flow ${id}`)
        return saved
    }
}

