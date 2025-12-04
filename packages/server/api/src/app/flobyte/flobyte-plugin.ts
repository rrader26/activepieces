import { FastifyInstance } from 'fastify'
import { ActivepiecesPlugin } from '../plugins/activepieces-plugin'
import { DataSource } from 'typeorm'
import { databaseConnection } from '../database/database-connection'
import { FlobyteFlowService } from './services/flobyte-flow-service'
import { FlobyteExecutionService } from './services/flobyte-execution-service'
import { FlobyteNodesPool } from './services/flobyte-nodes-pool'
import { FlobyteVariableService } from './services/flobyte-variable-service'
import { FlobyteChatHistoryService } from './services/flobyte-chat-history-service'
import { FlobyteFlowRunService } from './services/flobyte-flow-run-service'
import { FlobyteController } from './controllers/flobyte-controller'

let variableServiceInstance: FlobyteVariableService | null = null
let chatHistoryServiceInstance: FlobyteChatHistoryService | null = null
let flowRunServiceInstance: FlobyteFlowRunService | null = null

export class FlobytePlugin extends ActivepiecesPlugin {
    metadata = {
        name: 'flobyte',
        version: '1.0.0',
        description: 'Flobyte canvas and execution engine integration',
    }

    private nodesPool: FlobyteNodesPool | null = null
    private flowService: FlobyteFlowService | null = null
    private executionService: FlobyteExecutionService | null = null
    private controller: FlobyteController | null = null

    async beforeLoad(): Promise<void> {
        // Initialize nodes pool early
        this.nodesPool = new FlobyteNodesPool(this.logger)
        
        try {
            await this.nodesPool.initialize()
            this.logger.info('[Flobyte] Nodes pool initialized successfully')
        } catch (error) {
            this.logger.warn(`[Flobyte] Failed to initialize nodes pool: ${error}. Flobyte will work with limited functionality.`)
        }
    }

    async load(): Promise<void> {
        try {
            const appDataSource = databaseConnection()

            // Initialize services
            this.flowService = new FlobyteFlowService(appDataSource, this.logger)
            
            // Get socket.io server from app
            const socketServer = (this.app as any).io || null
            
            // Initialize variable service (shared instance)
            if (!variableServiceInstance) {
                variableServiceInstance = new FlobyteVariableService(appDataSource, this.logger)
            }

            // Initialize chat history service (shared instance)
            if (!chatHistoryServiceInstance) {
                chatHistoryServiceInstance = new FlobyteChatHistoryService(appDataSource, this.logger)
            }

            // Initialize flow run service (shared instance)
            if (!flowRunServiceInstance) {
                flowRunServiceInstance = new FlobyteFlowRunService(appDataSource, this.logger)
            }

            if (this.nodesPool) {
                this.executionService = new FlobyteExecutionService(
                    this.nodesPool,
                    this.logger,
                    appDataSource,
                    socketServer,
                    variableServiceInstance,
                    chatHistoryServiceInstance,
                    flowRunServiceInstance
                )
            } else {
                // Create a minimal nodes pool if initialization failed
                this.nodesPool = new FlobyteNodesPool(this.logger)
                this.executionService = new FlobyteExecutionService(
                    this.nodesPool,
                    this.logger,
                    appDataSource,
                    socketServer,
                    variableServiceInstance,
                    chatHistoryServiceInstance,
                    flowRunServiceInstance
                )
            }

            // Initialize controller
            this.controller = new FlobyteController(
                this.flowService,
                this.executionService,
                this.nodesPool,
                appDataSource,
                variableServiceInstance,
                chatHistoryServiceInstance,
                flowRunServiceInstance,
                this.logger
            )

            // Register routes
            this.controller.registerRoutes(this.app)

            // Inject appDataSource into execution service
            if (this.executionService) {
                (this.executionService as any).appDataSource = appDataSource
            }

            this.logger.info('[Flobyte] Plugin loaded successfully')
        } catch (error) {
            this.logger.error(`[Flobyte] Error loading plugin: ${error}`)
            throw error
        }
    }

    async unload(): Promise<void> {
        this.logger.info('[Flobyte] Plugin unloaded')
    }
}

