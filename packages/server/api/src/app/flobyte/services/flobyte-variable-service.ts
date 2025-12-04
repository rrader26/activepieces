import { FastifyBaseLogger } from 'fastify'
import { DataSource, Repository } from 'typeorm'
import { FlobyteFlowVariable, FlobyteFlowVariableEntity } from '../entities/flobyte-flow-variable.entity'
import { FlobyteGlobalVariable, FlobyteGlobalVariableEntity } from '../entities/flobyte-global-variable.entity'
import { apId } from '@activepieces/shared'

export class FlobyteVariableService {
    private flowVariableRepository: Repository<FlobyteFlowVariable>
    private globalVariableRepository: Repository<FlobyteGlobalVariable>
    private logger: FastifyBaseLogger

    constructor(appDataSource: DataSource, logger: FastifyBaseLogger) {
        this.flowVariableRepository = appDataSource.getRepository(FlobyteFlowVariableEntity)
        this.globalVariableRepository = appDataSource.getRepository(FlobyteGlobalVariableEntity)
        this.logger = logger
    }

    // ========== Flow Variables ==========

    /**
     * Create a flow variable
     */
    async createFlowVariable(params: {
        flowId: string
        projectId: string
        name: string
        value: string
        type: 'string' | 'number' | 'boolean' | 'json'
        description?: string
    }): Promise<FlobyteFlowVariable> {
        // Check if variable with same name already exists
        const existing = await this.flowVariableRepository.findOne({
            where: {
                flowId: params.flowId,
                name: params.name,
            },
        })

        if (existing) {
            throw new Error(`Variable with name "${params.name}" already exists in this flow`)
        }

        const variable: FlobyteFlowVariable = {
            id: apId(),
            flowId: params.flowId,
            projectId: params.projectId,
            name: params.name,
            value: params.value,
            type: params.type,
            description: params.description,
            created: new Date(),
            updated: new Date(),
        }

        const saved = await this.flowVariableRepository.save(variable)
        this.logger.info(`[Flobyte] Created flow variable ${saved.id} for flow ${params.flowId}`)
        return saved
    }

    /**
     * Get all variables for a flow
     */
    async getFlowVariables(flowId: string, projectId: string): Promise<FlobyteFlowVariable[]> {
        return await this.flowVariableRepository.find({
            where: {
                flowId,
                projectId,
            },
            order: {
                name: 'ASC',
            },
        })
    }

    /**
     * Get a flow variable by ID
     */
    async getFlowVariableById(id: string, flowId: string, projectId: string): Promise<FlobyteFlowVariable | null> {
        return await this.flowVariableRepository.findOne({
            where: {
                id,
                flowId,
                projectId,
            },
        })
    }

    /**
     * Update a flow variable
     */
    async updateFlowVariable(
        id: string,
        flowId: string,
        projectId: string,
        updates: Partial<Pick<FlobyteFlowVariable, 'name' | 'value' | 'type' | 'description'>>
    ): Promise<FlobyteFlowVariable> {
        const variable = await this.getFlowVariableById(id, flowId, projectId)
        if (!variable) {
            throw new Error(`Flow variable ${id} not found`)
        }

        // If name is being updated, check for conflicts
        if (updates.name && updates.name !== variable.name) {
            const existing = await this.flowVariableRepository.findOne({
                where: {
                    flowId,
                    name: updates.name,
                },
            })
            if (existing && existing.id !== id) {
                throw new Error(`Variable with name "${updates.name}" already exists in this flow`)
            }
        }

        Object.assign(variable, updates)
        variable.updated = new Date()

        const saved = await this.flowVariableRepository.save(variable)
        this.logger.info(`[Flobyte] Updated flow variable ${saved.id}`)
        return saved
    }

    /**
     * Delete a flow variable
     */
    async deleteFlowVariable(id: string, flowId: string, projectId: string): Promise<void> {
        const result = await this.flowVariableRepository.delete({
            id,
            flowId,
            projectId,
        })

        if (result.affected === 0) {
            throw new Error(`Flow variable ${id} not found`)
        }

        this.logger.info(`[Flobyte] Deleted flow variable ${id}`)
    }

    // ========== Global Variables ==========

    /**
     * Create a global variable
     */
    async createGlobalVariable(params: {
        projectId: string
        name: string
        value: string
        type: 'string' | 'number' | 'boolean' | 'json'
        description?: string
    }): Promise<FlobyteGlobalVariable> {
        // Check if variable with same name already exists
        const existing = await this.globalVariableRepository.findOne({
            where: {
                projectId: params.projectId,
                name: params.name,
            },
        })

        if (existing) {
            throw new Error(`Global variable with name "${params.name}" already exists`)
        }

        const variable: FlobyteGlobalVariable = {
            id: apId(),
            projectId: params.projectId,
            name: params.name,
            value: params.value,
            type: params.type,
            description: params.description,
            created: new Date(),
            updated: new Date(),
        }

        const saved = await this.globalVariableRepository.save(variable)
        this.logger.info(`[Flobyte] Created global variable ${saved.id} for project ${params.projectId}`)
        return saved
    }

    /**
     * Get all global variables for a project
     */
    async getGlobalVariables(projectId: string): Promise<FlobyteGlobalVariable[]> {
        return await this.globalVariableRepository.find({
            where: {
                projectId,
            },
            order: {
                name: 'ASC',
            },
        })
    }

    /**
     * Get a global variable by ID
     */
    async getGlobalVariableById(id: string, projectId: string): Promise<FlobyteGlobalVariable | null> {
        return await this.globalVariableRepository.findOne({
            where: {
                id,
                projectId,
            },
        })
    }

    /**
     * Update a global variable
     */
    async updateGlobalVariable(
        id: string,
        projectId: string,
        updates: Partial<Pick<FlobyteGlobalVariable, 'name' | 'value' | 'type' | 'description'>>
    ): Promise<FlobyteGlobalVariable> {
        const variable = await this.getGlobalVariableById(id, projectId)
        if (!variable) {
            throw new Error(`Global variable ${id} not found`)
        }

        // If name is being updated, check for conflicts
        if (updates.name && updates.name !== variable.name) {
            const existing = await this.globalVariableRepository.findOne({
                where: {
                    projectId,
                    name: updates.name,
                },
            })
            if (existing && existing.id !== id) {
                throw new Error(`Global variable with name "${updates.name}" already exists`)
            }
        }

        Object.assign(variable, updates)
        variable.updated = new Date()

        const saved = await this.globalVariableRepository.save(variable)
        this.logger.info(`[Flobyte] Updated global variable ${saved.id}`)
        return saved
    }

    /**
     * Delete a global variable
     */
    async deleteGlobalVariable(id: string, projectId: string): Promise<void> {
        const result = await this.globalVariableRepository.delete({
            id,
            projectId,
        })

        if (result.affected === 0) {
            throw new Error(`Global variable ${id} not found`)
        }

        this.logger.info(`[Flobyte] Deleted global variable ${id}`)
    }

    /**
     * Get all variables (flow + global) for a specific flow
     * Used by variable resolver to resolve {{variable}} references
     */
    async getAllVariablesForFlow(flowId: string, projectId: string): Promise<{
        flowVariables: FlobyteFlowVariable[]
        globalVariables: FlobyteGlobalVariable[]
    }> {
        const [flowVariables, globalVariables] = await Promise.all([
            this.getFlowVariables(flowId, projectId),
            this.getGlobalVariables(projectId),
        ])

        return {
            flowVariables,
            globalVariables,
        }
    }
}

