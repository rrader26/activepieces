import { exceptionHandler } from '@activepieces/server-shared'
import { ConsumeJobResponse, ConsumeJobResponseStatus, ExecuteFlobyteFlowJobData } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { DataSource } from 'typeorm'

// Dynamic import for engine-response-watcher to avoid circular dependencies
let engineResponseWatcherModule: any = null

async function getEngineResponseWatcher(log: FastifyBaseLogger) {
    if (!engineResponseWatcherModule) {
        const apiPath = process.env.NODE_ENV === 'production' 
            ? '../../../api/dist/app/workers/engine-response-watcher'
            : '../../../../api/src/app/workers/engine-response-watcher'
        
        engineResponseWatcherModule = await import(apiPath)
    }
    return engineResponseWatcherModule.engineResponseWatcher(log)
}

// Dynamic imports to avoid circular dependencies
let FlobyteExecutionService: any
let FlobyteNodesPool: any
let FlobyteVariableService: any
let FlobyteChatHistoryService: any
let FlobyteFlowRunService: any
let FlobyteFlowService: any

async function getFlobyteServices(log: FastifyBaseLogger) {
    if (!FlobyteExecutionService) {
        // Lazy load to avoid circular dependencies
        // Use path that works in both dev and production builds
        const apiPath = process.env.NODE_ENV === 'production' 
            ? '../../../api/dist/app/flobyte/services'
            : '../../../../api/src/app/flobyte/services'
        
        const flobyteModule = await import(`${apiPath}/flobyte-execution-service`)
        const nodesPoolModule = await import(`${apiPath}/flobyte-nodes-pool`)
        const variableServiceModule = await import(`${apiPath}/flobyte-variable-service`)
        const chatHistoryModule = await import(`${apiPath}/flobyte-chat-history-service`)
        const flowRunServiceModule = await import(`${apiPath}/flobyte-flow-run-service`)
        const flowServiceModule = await import(`${apiPath}/flobyte-flow-service`)
        const dbModule = await import(`${apiPath.replace('/flobyte/services', '/database/database-connection')}`)
        
        FlobyteExecutionService = flobyteModule.FlobyteExecutionService
        FlobyteNodesPool = nodesPoolModule.FlobyteNodesPool
        FlobyteVariableService = variableServiceModule.FlobyteVariableService
        FlobyteChatHistoryService = chatHistoryModule.FlobyteChatHistoryService
        FlobyteFlowRunService = flowRunServiceModule.FlobyteFlowRunService
        FlobyteFlowService = flowServiceModule.FlobyteFlowService
        
        // Store databaseConnection function
        ;(global as any).__flobyteDatabaseConnection = dbModule.databaseConnection
    }

    const databaseConnection = (global as any).__flobyteDatabaseConnection
    const appDataSource = databaseConnection() as DataSource
    
    // Initialize services
    const nodesPool = new FlobyteNodesPool(log)
    await nodesPool.initialize()
    
    const variableService = new FlobyteVariableService(appDataSource, log)
    const chatHistoryService = new FlobyteChatHistoryService(appDataSource, log)
    const flowRunService = new FlobyteFlowRunService(appDataSource, log)
    const flowService = new FlobyteFlowService(appDataSource, log)
    
    const executionService = new FlobyteExecutionService(
        nodesPool,
        log,
        appDataSource,
        undefined, // socketServer - not available in worker
        variableService,
        chatHistoryService,
        flowRunService
    )

    return { executionService, nodesPool, flowService }
}

export const flobyteFlowJobExecutor = (log: FastifyBaseLogger) => ({
    async executeFlow({
        jobData,
        workerToken,
    }: {
        jobData: ExecuteFlobyteFlowJobData
        workerToken: string
    }): Promise<ConsumeJobResponse> {
        try {
            const { executionService, nodesPool, flowService } = await getFlobyteServices(log)

            // Get the flow
            const flow = await flowService.getById(jobData.flowId, jobData.projectId)
            if (!flow) {
                log.warn(`[Flobyte] Flow ${jobData.flowId} not found`)
                return {
                    status: ConsumeJobResponseStatus.OK,
                }
            }

            // Execute the flow
            const result = await executionService.executeFlow({
                componentNodes: nodesPool.componentNodes,
                incomingInput: jobData.incomingInput as any,
                chatflow: flow,
                chatId: jobData.chatId || `chat-${Date.now()}`,
                appDataSource: (global as any).__flobyteDatabaseConnection() as DataSource,
                signal: undefined,
                projectId: jobData.projectId,
                platformId: jobData.platformId,
                activepiecesFlowId: flow.activepiecesFlowId,
                socketServer: undefined, // Not available in worker
                streaming: jobData.streaming || false,
            })

            // If synchronous, send result back via engine response watcher
            if (jobData.synchronousHandlerId && jobData.httpRequestId) {
                const engineResponseWatcher = await getEngineResponseWatcher(log)
                await engineResponseWatcher.sendResponse(jobData.httpRequestId, {
                    status: 200,
                    body: result,
                    headers: {},
                })
            }

            return {
                status: ConsumeJobResponseStatus.OK,
            }
        } catch (e) {
            exceptionHandler.handle(e, log)
            
            // If synchronous, send error back
            if (jobData.synchronousHandlerId && jobData.httpRequestId) {
                const engineResponseWatcher = await getEngineResponseWatcher(log)
                await engineResponseWatcher.sendResponse(jobData.httpRequestId, {
                    status: 500,
                    body: { error: e instanceof Error ? e.message : 'Unknown error' },
                    headers: {},
                })
            }
            
            throw e
        }
    },
})

