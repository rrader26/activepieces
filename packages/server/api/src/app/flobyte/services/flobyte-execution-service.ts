import { FastifyBaseLogger } from 'fastify'
import { DataSource } from 'typeorm'
import { FlobyteNodesPool } from './flobyte-nodes-pool'
import { FlobyteDataStream } from './flobyte-data-stream'
import { FlobyteVariableResolver } from './flobyte-variable-resolver'
import { FlobyteVariableService } from './flobyte-variable-service'
import { FlobyteChatHistoryService } from './flobyte-chat-history-service'
import { FlobyteFlowRunService } from './flobyte-flow-run-service'
import { FlobyteFlowRunStatus } from '../entities/flobyte-flow-run.entity'
import { IExecuteFlowParams, IReactFlowObject, IReactFlowNode, IReactFlowEdge, IncomingInput } from './flobyte-interfaces'
import { FlobyteFlow } from '../entities/flobyte-flow.entity'
import { appConnectionService } from '../../app-connection/app-connection-service/app-connection-service'
import { testTriggerService } from '../../trigger/test-trigger/test-trigger-service'
import { flowService } from '../../flows/flow/flow.service'
import { flowVersionService } from '../../flows/flow-version/flow-version.service'
import { FlowOperationType, FlowTriggerType, TriggerTestStrategy, WebsocketClientEvent, FlobyteNodeExecutionUpdate, FlobyteFlowExecutionUpdate } from '@activepieces/shared'
import { Server } from 'socket.io'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'
import { projectService } from '../../project/project-service'

export class FlobyteExecutionService {
    private nodesPool: FlobyteNodesPool
    private logger: FastifyBaseLogger
    private appDataSource: DataSource
    private variableService: FlobyteVariableService | null = null
    private chatHistoryService: FlobyteChatHistoryService | null = null
    private flowRunService: FlobyteFlowRunService | null = null
    private projectId: string = ''
    private platformId: string = ''
    private socketServer: Server | null = null

    constructor(nodesPool: FlobyteNodesPool, logger: FastifyBaseLogger, appDataSource: DataSource, socketServer?: Server, variableService?: FlobyteVariableService, chatHistoryService?: FlobyteChatHistoryService, flowRunService?: FlobyteFlowRunService) {
        this.nodesPool = nodesPool
        this.logger = logger
        this.appDataSource = appDataSource
        this.variableService = variableService || null
        this.chatHistoryService = chatHistoryService || null
        this.flowRunService = flowRunService || null
        this.socketServer = socketServer || null
    }
    
    /**
     * Emit WebSocket event for node execution update
     */
    private emitNodeUpdate(update: FlobyteNodeExecutionUpdate) {
        if (this.socketServer && this.projectId) {
            this.logger.debug(`[Flobyte] Emitting node update: ${update.nodeId} status=${update.status} flowId=${update.flowId} projectId=${this.projectId}`)
            
            // Emit the appropriate event based on status
            if (update.status === 'running') {
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_NODE_STARTED, update)
            } else if (update.status === 'success') {
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_NODE_FINISHED, update)
            } else if (update.status === 'error') {
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_NODE_ERROR, update)
            } else {
                // Default to progress for any other status
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_NODE_PROGRESS, update)
            }
        } else {
            this.logger.warn(`[Flobyte] Cannot emit node update - socketServer=${!!this.socketServer} projectId=${this.projectId}`)
        }
    }
    
    /**
     * Emit WebSocket event for flow execution update
     */
    private emitFlowUpdate(update: FlobyteFlowExecutionUpdate) {
        if (this.socketServer && this.projectId) {
            this.logger.debug(`[Flobyte] Emitting flow update: flowId=${update.flowId} status=${update.status} projectId=${this.projectId}`)
            if (update.status === 'started') {
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_FLOW_STARTED, update)
            } else {
                this.socketServer.to(this.projectId).emit(WebsocketClientEvent.FLOBYTE_FLOW_FINISHED, update)
            }
        } else {
            this.logger.warn(`[Flobyte] Cannot emit flow update - socketServer=${!!this.socketServer} projectId=${this.projectId}`)
        }
    }

    /**
     * Create a new data stream for an execution
     */
    private createDataStream(): FlobyteDataStream {
        return new FlobyteDataStream(this.logger as any)
    }

    /**
     * Execute a Flobyte flow
     */
    async executeFlow(params: IExecuteFlowParams & { projectId?: string; platformId?: string; activepiecesFlowId?: string; socketServer?: Server; streamCallback?: (chunk: any) => void }): Promise<any> {
        const { chatflow, incomingInput, chatId, projectId, platformId, activepiecesFlowId, socketServer, streamCallback } = params
        const flowId = chatflow.id // Store flowId for use in catch block
        let flowRunId: string | null = null
        const startTime = Date.now()
        
        try {
            this.projectId = projectId || ''
            this.platformId = platformId || ''
            
            // Update socket server if provided (it might not be available during initialization)
            if (socketServer) {
                this.socketServer = socketServer
            }
            
            // Store activepiecesFlowId for use in executeNode
            ;(this as any).activepiecesFlowId = activepiecesFlowId

            // Create flow run record
            if (this.flowRunService && this.projectId) {
                try {
                    const run = await this.flowRunService.create({
                        projectId: this.projectId,
                        flowId: flowId,
                        status: FlobyteFlowRunStatus.RUNNING,
                        chatId: chatId,
                        incomingInput: incomingInput,
                    })
                    flowRunId = run.id
                    this.logger.info(`[Flobyte] Created flow run ${flowRunId} for flow ${flowId}`)
                    
                    // Log audit event for flow run started
                    try {
                        const platformId = this.platformId || await projectService.getPlatformId(this.projectId)
                        await customAuditLogService.logSystemEvent(platformId, {
                            action: CustomAuditEventName.FLOBYTE_FLOW_RUN_STARTED,
                            resource: 'flobyte.flow.run',
                            resourceId: run.id,
                            data: {
                                flowId: flowId,
                                flowName: chatflow.name,
                                chatId: chatId,
                            },
                        }, this.logger)
                    } catch (auditError: any) {
                        this.logger.warn(`[Flobyte] Failed to log audit event for flow run start: ${auditError.message}`)
                    }
                } catch (error: any) {
                    this.logger.warn(`[Flobyte] Failed to create flow run: ${error.message}`)
                }
            }

            // Load chat history if available and not provided in incomingInput
            let chatHistory = incomingInput?.history || []
            if (this.chatHistoryService && chatId && !incomingInput?.history) {
                try {
                    const loadedHistory = await this.chatHistoryService.getChatHistoryForLLM(
                        chatflow.id,
                        chatId,
                        this.projectId,
                        50 // Limit to last 50 messages
                    )
                    chatHistory = loadedHistory.map((msg) => ({
                        role: msg.role === 'user' ? 'userMessage' : 'apiMessage',
                        content: msg.content,
                    }))
                } catch (error: any) {
                    this.logger.warn(`[Flobyte] Failed to load chat history: ${error.message}`)
                }
            }

            // Parse flow data
            const flowData: IReactFlowObject = JSON.parse(chatflow.flowData)
            const nodes = flowData.nodes || []
            const edges = flowData.edges || []

            this.logger.info(`[Flobyte] Executing flow ${chatflow.id} with ${nodes.length} nodes`)

            // Emit flow started event
            this.emitFlowUpdate({
                flowId: flowId,
                status: 'started',
            })

            // Create data stream for this execution
            const dataStream = this.createDataStream()

            // Build execution graph
            const graph = this.buildExecutionGraph(nodes, edges)
            
            // Find starting nodes (nodes with no incoming edges)
            const startingNodes = nodes.filter((node) => {
                const hasIncomingEdges = edges.some((edge) => edge.target === node.id)
                return !hasIncomingEdges
            })

            if (startingNodes.length === 0) {
                throw new Error('No starting nodes found in flow')
            }

            // Execute nodes in topological order
            const executedNodes = new Map<string, any>()
            const executionQueue = [...startingNodes]
            const visited = new Set<string>()

            while (executionQueue.length > 0) {
                const currentNode = executionQueue.shift()!
                
                if (visited.has(currentNode.id)) {
                    continue
                }

                visited.add(currentNode.id)

                // Get input data from connected nodes and resolve variables
                const inputData = await this.getNodeInputData(currentNode, edges, dataStream, incomingInput, chatflow.id)

                // Execute the node
                const nodeStartTime = Date.now()
                try {
                    // Emit node started event
                    this.emitNodeUpdate({
                        flowId: flowId,
                        nodeId: currentNode.id,
                        nodeName: currentNode.data?.name || currentNode.id,
                        status: 'running',
                    })
                    
                    const nodeResult = await this.executeNode(currentNode, inputData, chatId || 'default-chat-id', streamCallback)
                    const nodeDuration = Date.now() - nodeStartTime
                    executedNodes.set(currentNode.id, nodeResult)
                    
                    // Emit node finished event
                    this.emitNodeUpdate({
                        flowId: flowId,
                        nodeId: currentNode.id,
                        nodeName: currentNode.data?.name || currentNode.id,
                        status: 'success',
                        output: nodeResult,
                        duration: nodeDuration,
                    })

                    // If streaming, send node result via stream callback
                    if (streamCallback && nodeResult) {
                        const streamData = typeof nodeResult === 'string' 
                            ? { text: nodeResult }
                            : nodeResult
                        streamCallback({
                            nodeId: currentNode.id,
                            nodeName: currentNode.data?.name || currentNode.id,
                            data: streamData,
                        })
                    }

                    // Store result in data stream for variable resolution
                    const nodeName = currentNode.data?.name || currentNode.id
                    dataStream.setNodeOutput(currentNode.id, nodeName, nodeResult)

                    // Add dependent nodes to queue
                    const dependentNodes = graph.get(currentNode.id) || []
                    for (const dependentNodeId of dependentNodes) {
                        const dependentNode = nodes.find((n) => n.id === dependentNodeId)
                        if (dependentNode && !visited.has(dependentNodeId)) {
                            // Check if all dependencies are executed
                            const allDependenciesExecuted = edges
                                .filter((e) => e.target === dependentNodeId)
                                .every((e) => executedNodes.has(e.source))
                            
                            if (allDependenciesExecuted) {
                                executionQueue.push(dependentNode)
                            }
                        }
                    }
                } catch (error: any) {
                    const nodeDuration = Date.now() - nodeStartTime
                    this.logger.error(`[Flobyte] Error executing node ${currentNode.id}: ${error.message}`)
                    
                    // Emit node error event
                    this.emitNodeUpdate({
                        flowId: flowId,
                        nodeId: currentNode.id,
                        nodeName: currentNode.data?.name || currentNode.id,
                        status: 'error',
                        error: error.message,
                        duration: nodeDuration,
                    })
                    
                    throw new Error(`Failed to execute node ${currentNode.data?.name || currentNode.id}: ${error.message}`)
                }
            }

            // Find ending nodes (nodes with no outgoing edges)
            const endingNodes = nodes.filter((node) => {
                const hasOutgoingEdges = edges.some((edge) => edge.source === node.id)
                return !hasOutgoingEdges
            })

            // Collect results from ending nodes
            const results: any[] = []
            for (const endingNode of endingNodes) {
                if (executedNodes.has(endingNode.id)) {
                    results.push(executedNodes.get(endingNode.id))
                }
            }

            // Return the result (use first ending node result, or combine if multiple)
            const finalResult = results.length > 0 ? results[0] : { text: 'Flow executed successfully' }

            // Save assistant response to chat history if chat history service is available
            if (this.chatHistoryService && incomingInput?.question) {
                try {
                    // Save user message
                    await this.chatHistoryService.saveMessage({
                        flowId: chatflow.id,
                        projectId: this.projectId,
                        chatId: chatId || 'default-chat-id',
                        role: 'user',
                        content: incomingInput.question,
                    })

                    // Save assistant response
                    const assistantMessage = typeof finalResult === 'string' 
                        ? finalResult 
                        : finalResult?.text || finalResult?.answer || JSON.stringify(finalResult)
                    
                    await this.chatHistoryService.saveMessage({
                        flowId: chatflow.id,
                        projectId: this.projectId,
                        chatId: chatId || 'default-chat-id',
                        role: 'assistant',
                        content: assistantMessage,
                        metadata: { result: finalResult },
                    })
                } catch (error: any) {
                    this.logger.warn(`[Flobyte] Failed to save chat history: ${error.message}`)
                }
            }

            // Emit flow finished event
            this.emitFlowUpdate({
                flowId: flowId,
                status: 'finished',
                result: finalResult,
            })

            // Update flow run record on success
            if (this.flowRunService && flowRunId) {
                try {
                    const duration = Date.now() - startTime
                    // Convert executedNodes Map to plain object for storage
                    const executionDataObj: Record<string, any> = {}
                    executedNodes.forEach((value, key) => {
                        executionDataObj[key] = value
                    })
                    
                    await this.flowRunService.update(flowRunId, {
                        status: FlobyteFlowRunStatus.SUCCEEDED,
                        duration: duration,
                        finishTime: new Date(),
                        result: finalResult,
                        executionData: executionDataObj, // Store node execution data
                    })
                    this.logger.debug(`[Flobyte] Updated flow run ${flowRunId} to SUCCEEDED`)
                    
                    // Log audit event for flow run finished
                    try {
                        const platformId = this.platformId || await projectService.getPlatformId(this.projectId)
                        await customAuditLogService.logSystemEvent(platformId, {
                            action: CustomAuditEventName.FLOBYTE_FLOW_RUN_FINISHED,
                            resource: 'flobyte.flow.run',
                            resourceId: flowRunId,
                            data: {
                                flowId: flowId,
                                flowName: chatflow.name,
                                duration: duration,
                                status: 'SUCCEEDED',
                            },
                        }, this.logger)
                    } catch (auditError: any) {
                        this.logger.warn(`[Flobyte] Failed to log audit event for flow run finish: ${auditError.message}`)
                    }
                } catch (error: any) {
                    this.logger.warn(`[Flobyte] Failed to update flow run: ${error.message}`)
                }
            }

            return {
                result: finalResult,
                chatId: chatId || 'temp-chat-id',
            }
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error executing flow: ${error.message}`)
            
            // Emit flow error event
            this.emitFlowUpdate({
                flowId: flowId,
                status: 'error',
                error: error.message,
            })

            // Update flow run record on error
            if (this.flowRunService && flowRunId) {
                try {
                    const duration = Date.now() - startTime
                    // Find the failed node from the error message or execution state
                    const failedNodeMatch = error.message?.match(/node\s+([^\s]+)/i)
                    const failedNodeId = failedNodeMatch ? failedNodeMatch[1] : undefined
                    
                    await this.flowRunService.update(flowRunId, {
                        status: FlobyteFlowRunStatus.FAILED,
                        duration: duration,
                        finishTime: new Date(),
                        error: error.message,
                        failedNodeId: failedNodeId,
                    })
                    this.logger.debug(`[Flobyte] Updated flow run ${flowRunId} to FAILED`)
                    
                    // Log audit event for flow run failed
                    try {
                        const platformId = this.platformId || await projectService.getPlatformId(this.projectId)
                        await customAuditLogService.logSystemEvent(platformId, {
                            action: CustomAuditEventName.FLOBYTE_FLOW_RUN_FAILED,
                            resource: 'flobyte.flow.run',
                            resourceId: flowRunId,
                            data: {
                                flowId: flowId,
                                flowName: chatflow.name,
                                duration: duration,
                                status: 'FAILED',
                                error: error.message,
                                failedNodeId: failedNodeId,
                            },
                        }, this.logger)
                    } catch (auditError: any) {
                        this.logger.warn(`[Flobyte] Failed to log audit event for flow run failure: ${auditError.message}`)
                    }
                } catch (updateError: any) {
                    this.logger.warn(`[Flobyte] Failed to update flow run on error: ${updateError.message}`)
                }
            }
            
            throw error
        }
    }

    /**
     * Build execution graph from nodes and edges
     */
    private buildExecutionGraph(nodes: IReactFlowNode[], edges: IReactFlowEdge[]): Map<string, string[]> {
        const graph = new Map<string, string[]>()
        
        for (const node of nodes) {
            graph.set(node.id, [])
        }

        for (const edge of edges) {
            const dependents = graph.get(edge.source) || []
            dependents.push(edge.target)
            graph.set(edge.source, dependents)
        }

        return graph
    }

    /**
     * Get input data for a node from its connected nodes and resolve variables
     */
    private async getNodeInputData(
        node: IReactFlowNode,
        edges: IReactFlowEdge[],
        dataStream: FlobyteDataStream,
        incomingInput: IncomingInput,
        flowId?: string
    ): Promise<any> {
        const inputData: any = {}

        // Start with node's own configured inputs
        if (node.data?.inputs) {
            Object.assign(inputData, node.data.inputs)
        }

        // Get data from connected source nodes via data stream
        const incomingEdges = edges.filter((edge) => edge.target === node.id)
        for (const edge of incomingEdges) {
            const sourceOutput = dataStream.getNodeOutput(edge.source)
            if (sourceOutput) {
                // Merge source result into input data
                // Priority: source node output > node's own inputs
                if (sourceOutput.data.text) {
                    inputData.text = sourceOutput.data.text
                }
                if (sourceOutput.data.question) {
                    inputData.question = sourceOutput.data.question
                }
                // Merge other properties from source result
                Object.keys(sourceOutput.data).forEach((key) => {
                    if (key !== 'text' && key !== 'question') {
                        inputData[key] = sourceOutput.data[key]
                    }
                })
            }
        }

        // Add incoming input (question, history, etc.) - highest priority
        const incomingData: Record<string, any> = {}
        if (incomingInput.question) {
            incomingData.question = incomingInput.question
            incomingData.text = incomingInput.question
        }
        if (incomingInput.history) {
            incomingData.history = incomingInput.history
        }
        if (incomingInput.vars) {
            Object.assign(incomingData, incomingInput.vars)
        }

        // Load flow and global variables if variable service is available
        let flowVariables: any[] = []
        let globalVariables: any[] = []
        
        if (this.variableService && this.projectId) {
            try {
                if (flowId) {
                    const allVars = await this.variableService.getAllVariablesForFlow(flowId, this.projectId)
                    flowVariables = allVars.flowVariables
                    globalVariables = allVars.globalVariables
                } else {
                    // If no flowId, at least get global variables
                    globalVariables = await this.variableService.getGlobalVariables(this.projectId)
                }
            } catch (error: any) {
                this.logger.warn(`[Flobyte] Failed to load variables: ${error.message}`)
            }
        }

        // Create variable resolver and resolve all variables in input data
        const resolver = new FlobyteVariableResolver(dataStream, this.logger as any, incomingData, flowVariables, globalVariables)
        const resolvedInput = await resolver.resolve(inputData)

        // Merge resolved input with incoming data (incoming data takes priority)
        return {
            ...resolvedInput,
            ...incomingData,
        }
    }

    /**
     * Execute a single node
     */
    private async executeNode(node: IReactFlowNode, inputData: any, chatId: string, streamCallback?: (chunk: any) => void): Promise<any> {
        const nodeName = node.data?.name
        if (!nodeName) {
            throw new Error(`Node ${node.id} has no name`)
        }

        // Check if this is an Activepieces trigger
        const isActivepiecesTrigger = nodeName.startsWith('ap-@activepieces/')
        
        if (isActivepiecesTrigger) {
            return await this.executeActivepiecesTrigger(node, inputData)
        }

        const nodeDefinition = this.nodesPool.componentNodes[nodeName]
        if (!nodeDefinition) {
            throw new Error(`Node ${nodeName} not found in nodes pool`)
        }

        // Use the node instance from the pool (already loaded)
        const nodeInstance = nodeDefinition

        try {
            // Prepare node data with all required fields
            const nodeData = {
                id: node.id || node.data?.id || nodeName,
                name: nodeName,
                label: node.data?.label || nodeDefinition.label || nodeName,
                type: node.data?.type || nodeDefinition.type || '',
                category: node.data?.category || nodeDefinition.category || '',
                inputs: {
                    ...node.data?.inputs,
                    ...inputData,
                },
                outputs: node.data?.outputs || nodeDefinition.outputs || {},
                instance: node.data?.instance,
            }

            // Handle credentials if the node requires them
            if (nodeDefinition.credential && nodeDefinition.credential.credentialNames) {
                for (const credName of nodeDefinition.credential.credentialNames) {
                    // Check if credential is in input data
                    if (inputData[credName]) {
                        // Credential is already provided in inputs
                        continue
                    }
                    
                    // Try to get credential from node data
                    if (node.data?.credential && node.data.credential[credName]) {
                        nodeData.inputs[credName] = node.data.credential[credName]
                    } else if (node.data?.inputs && node.data.inputs[credName]) {
                        // Check if it's an Activepieces connection externalId
                        const connectionExternalId = node.data.inputs[credName]
                        if (typeof connectionExternalId === 'string' && connectionExternalId) {
                            try {
                                // Try to resolve as Activepieces connection
                                const connection = await appConnectionService(this.logger).getOne({
                                    externalId: connectionExternalId,
                                    projectId: this.projectId,
                                    platformId: this.platformId,
                                })
                                
                                if (connection && connection.value) {
                                    // Use the connection value as the credential
                                    // Map connection value to the credential format expected by the node
                                    nodeData.inputs[credName] = connection.value
                                    this.logger.debug(`[Flobyte] Resolved Activepieces connection ${connectionExternalId} for credential ${credName}`)
                                }
                            } catch (err: any) {
                                // If connection not found, log warning but continue
                                this.logger.warn(`[Flobyte] Could not resolve connection ${connectionExternalId} for credential ${credName}: ${err.message}`)
                            }
                        }
                    }
                }
            }

            // Prepare options for node execution (matching Flowise's structure)
            const options: any = {
                chatId: chatId || 'default-chat-id',
                chatflowid: nodeData.id,
                logger: this.logger,
                appDataSource: this.appDataSource,
                databaseEntities: {}, // Can be extended if needed
            }

            // Initialize the node if it has an init method
            if (typeof nodeInstance.init === 'function') {
                const question = inputData.question || inputData.text || ''
                await nodeInstance.init(nodeData, question, options)
            }

            // Run the node
            if (typeof nodeInstance.run !== 'function') {
                throw new Error(`Node ${nodeName} does not have a run method`)
            }

            const question = inputData.question || inputData.text || ''
            const result = await nodeInstance.run(nodeData, question, options)

            // Return result in standard format
            if (typeof result === 'string') {
                return { text: result }
            } else if (typeof result === 'object' && result !== null) {
                // Preserve the result structure but ensure it has at least a text field
                if (!result.text && !result.json) {
                    result.text = JSON.stringify(result)
                }
                return result
            } else {
                return { text: String(result) }
            }
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error executing node ${nodeName}: ${error.message}`)
            this.logger.error(`[Flobyte] Stack trace: ${error.stack}`)
            throw error
        }
    }

    /**
     * Execute an Activepieces trigger node
     */
    private async executeActivepiecesTrigger(node: IReactFlowNode, inputData: any): Promise<any> {
        try {
            // Extract trigger information from node data
            const nodeData = node.data || {}
            
            // Try to get pieceName, pieceVersion, and triggerName from node data
            // These should be set when the node is created from the palette
            let pieceName = nodeData.pieceName
            let pieceVersion = nodeData.pieceVersion || 'latest'
            let triggerName = nodeData.triggerName
            
            // If not directly available, try to parse from node name
            // Node name format: "ap-@activepieces/piece-schedule" or "ap-@activepieces/piece-schedule-ap-@activepieces/piece-schedule"
            if (!pieceName && nodeData.name) {
                const name = nodeData.name
                if (name.startsWith('ap-@activepieces/')) {
                    // Extract piece name (e.g., "@activepieces/piece-schedule")
                    const match = name.match(/^ap-(@activepieces\/[^-]+)/)
                    if (match) {
                        pieceName = match[1]
                    }
                }
            }
            
            // If triggerName is not set, try to get it from the triggers array
            if (!triggerName && nodeData.triggers && Array.isArray(nodeData.triggers) && nodeData.triggers.length > 0) {
                // Use the first trigger if only one, or try to find the selected one
                const selectedTrigger = nodeData.triggers.find((t: any) => t.selected) || nodeData.triggers[0]
                triggerName = selectedTrigger?.name || selectedTrigger?.triggerName
            }
            
            // If still no triggerName, try to extract from node name
            if (!triggerName && nodeData.name) {
                const name = nodeData.name
                // Try to extract trigger name from patterns like "ap-@activepieces/piece-schedule-triggerName"
                const parts = name.split('-')
                if (parts.length > 2) {
                    // Skip "ap" and piece name parts, join the rest as trigger name
                    const piecePartIndex = parts.findIndex((p: string) => p.startsWith('@activepieces'))
                    if (piecePartIndex >= 0 && piecePartIndex < parts.length - 1) {
                        triggerName = parts.slice(piecePartIndex + 1).join('-')
                    }
                }
            }
            
            const inputs = nodeData.inputs || {}
            
            if (!pieceName || !triggerName) {
                this.logger.warn(`[Flobyte] Activepieces trigger node ${node.id} missing pieceName or triggerName. nodeData: ${JSON.stringify(nodeData)}, pieceName: ${pieceName}, triggerName: ${triggerName}`)
                // Return simulated output if we can't determine the trigger
                return {
                    text: JSON.stringify({ simulated: true, error: 'Missing trigger configuration' }),
                    json: { simulated: true, error: 'Missing trigger configuration' },
                    payload: { simulated: true, error: 'Missing trigger configuration' },
                }
            }

            this.logger.info(`[Flobyte] Executing Activepieces trigger: ${pieceName}/${triggerName}`)

            // Get the Activepieces flow associated with this Flobyte flow
            const activepiecesFlowId = (this as any).activepiecesFlowId
            if (!activepiecesFlowId) {
                // If no Activepieces flow is associated, simulate trigger output
                this.logger.warn(`[Flobyte] No Activepieces flow ID found, simulating trigger output`)
                return {
                    text: JSON.stringify({ simulated: true, trigger: triggerName }),
                    json: { simulated: true, trigger: triggerName },
                    payload: { simulated: true, trigger: triggerName },
                }
            }

            // Get the Activepieces flow
            const apFlow = await flowService(this.logger).getOnePopulatedOrThrow({
                id: activepiecesFlowId,
                projectId: this.projectId,
            })

            // Test the trigger to get its output
            const testResult = await testTriggerService(this.logger).test({
                flowId: activepiecesFlowId,
                flowVersionId: apFlow.version.id,
                projectId: this.projectId,
                testStrategy: TriggerTestStrategy.SIMULATION,
            })

            // Get trigger events if available
            const triggerEventService = require('../../trigger/trigger-events/trigger-event.service').triggerEventService(this.logger)
            const events = await triggerEventService.list({
                projectId: this.projectId,
                flow: apFlow,
                cursor: null,
                limit: 1,
            })

            // Extract payload from the first event, or use test result
            const eventData = events.data && events.data.length > 0 ? events.data[0] : null
            const payload = eventData?.payload || testResult || {}

            // Return in standard format
            return {
                text: JSON.stringify(payload),
                json: payload,
                payload: payload,
            }
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error executing Activepieces trigger: ${error.message}`)
            this.logger.error(`[Flobyte] Stack trace: ${error.stack}`)
            // Return a simulated output on error so the flow can continue
            return {
                text: JSON.stringify({ error: error.message, simulated: true }),
                json: { error: error.message, simulated: true },
                payload: { error: error.message, simulated: true },
            }
        }
    }

    /**
     * Get all available nodes
     */
    getAvailableNodes() {
        return Object.keys(this.nodesPool.componentNodes).map((nodeName) => {
            const node = this.nodesPool.componentNodes[nodeName]
            return {
                name: nodeName,
                displayName: node.label || nodeName,
                category: node.category || 'Other',
                description: node.description || '',
                icon: node.icon || '',
            }
        })
    }

    /**
     * Get async options for a node parameter (e.g., models, credentials)
     */
    async getNodeAsyncOptions(nodeName: string, requestBody: any): Promise<any[]> {
        const node = this.nodesPool.componentNodes[nodeName]
        if (!node) {
            throw new Error(`Node ${nodeName} not found`)
        }

        const nodeData: any = requestBody.nodeData || {}
        const methodName = requestBody.loadMethod || nodeData.loadMethod || ''

        if (!methodName || !node.loadMethods || !node.loadMethods[methodName]) {
            this.logger.warn(`[Flobyte] No load method ${methodName} found for node ${nodeName}`)
            return []
        }

        try {
            const options = await node.loadMethods[methodName].call(node, nodeData, {
                appDataSource: this.appDataSource,
                databaseEntities: {},
                componentNodes: this.nodesPool.componentNodes,
                previousNodes: requestBody.previousNodes || [],
                currentNode: requestBody.currentNode || nodeData,
                searchOptions: requestBody.searchOptions || {},
                cachePool: {}, // Can be extended if needed
            })

            return Array.isArray(options) ? options : []
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error loading async options for ${nodeName}: ${error.message}`)
            return []
        }
    }

    /**
     * Test a single node with provided inputs
     */
    async testNode(nodeName: string, requestBody: any, appDataSource: any): Promise<any> {
        const node = this.nodesPool.componentNodes[nodeName]
        if (!node) {
            throw new Error(`Node ${nodeName} not found`)
        }

        // Get input parameters to validate required fields
        let inputParams: any[] = []
        if (node.inputs && Array.isArray(node.inputs)) {
            inputParams = node.inputs
        } else if (node.inputParams && Array.isArray(node.inputParams)) {
            inputParams = node.inputParams
        }

        // Validate required fields
        const providedInputs = requestBody.inputs || {}
        const missingRequiredFields: string[] = []
        
        for (const param of inputParams) {
            const paramName = param.name || param.label
            // Check if field is required (not optional)
            // In Flowise, fields are required by default unless optional is true
            const isOptional = param.optional === true || param.optional === 'true'
            const hasDefault = param.default !== undefined && param.default !== null && param.default !== ''
            
            // Field is required if it's not optional and has no default
            if (!isOptional && !hasDefault) {
                const value = providedInputs[paramName]
                // Check if value is empty (null, undefined, empty string, empty array, empty object)
                if (value === null || value === undefined || value === '' || 
                    (Array.isArray(value) && value.length === 0) ||
                    (typeof value === 'object' && Object.keys(value).length === 0)) {
                    const fieldLabel = param.label || paramName || 'Unknown field'
                    missingRequiredFields.push(fieldLabel)
                }
            }
        }

        // Return error if required fields are missing
        if (missingRequiredFields.length > 0) {
            return {
                success: false,
                error: `Missing required fields: ${missingRequiredFields.join(', ')}`,
                missingFields: missingRequiredFields,
            }
        }

        const nodeData: any = {
            id: `test-${Date.now()}`,
            name: nodeName,
            label: node.label || nodeName,
            type: node.type || '',
            category: node.category || '',
            inputs: providedInputs,
            outputs: {},
        }

        // Handle credentials if needed
        if (node.credential && node.credential.credentialNames) {
            for (const credName of node.credential.credentialNames) {
                if (requestBody.credentials && requestBody.credentials[credName]) {
                    nodeData.inputs[credName] = requestBody.credentials[credName]
                }
            }
        }

        const options: any = {
            chatId: `test-${Date.now()}`,
            chatflowid: nodeData.id,
            logger: this.logger,
            appDataSource: appDataSource,
            databaseEntities: {},
        }

        try {
            // Initialize the node if it has an init method
            if (typeof node.init === 'function') {
                const question = nodeData.inputs.question || nodeData.inputs.text || ''
                await node.init(nodeData, question, options)
            }

            // Run the node
            if (typeof node.run !== 'function') {
                throw new Error(`Node ${nodeName} does not have a run method`)
            }

            const question = nodeData.inputs.question || nodeData.inputs.text || ''
            const result = await node.run(nodeData, question, options)

            // Return result in standard format
            if (typeof result === 'string') {
                return { success: true, output: { text: result } }
            } else if (typeof result === 'object' && result !== null) {
                return { success: true, output: result }
            } else {
                return { success: true, output: { text: String(result) } }
            }
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error testing node ${nodeName}: ${error.message}`)
            return {
                success: false,
                error: error.message || 'Failed to test node',
            }
        }
    }

    /**
     * Get a specific node by name with full details
     */
    getNodeByName(name: string) {
        const node = this.nodesPool.componentNodes[name]
        if (!node) {
            return null
        }

        // Flowise nodes use 'inputs' not 'inputParams'!
        // The INode interface has 'inputs: INodeParams[]' property
        let inputParams: any[] = []
        
        // Flowise nodes define inputs as a property in the constructor
        if (node.inputs && Array.isArray(node.inputs)) {
            inputParams = node.inputs
        }
        // Some nodes might use inputParams as an alias
        else if (node.inputParams && Array.isArray(node.inputParams)) {
            inputParams = node.inputParams
        }

        // Get inputAnchors and outputAnchors similarly
        let inputAnchors: any[] = []
        let outputAnchors: any[] = []
        
        if (node.inputAnchors) {
            inputAnchors = Array.isArray(node.inputAnchors) ? node.inputAnchors : []
        } else if (typeof node.inputAnchors === 'function') {
            try {
                inputAnchors = node.inputAnchors() || []
            } catch (e) {
                this.logger.warn(`[Flobyte] Error calling inputAnchors() for node ${name}: ${e}`)
            }
        }
        
        if (node.outputAnchors) {
            outputAnchors = Array.isArray(node.outputAnchors) ? node.outputAnchors : []
        } else if (typeof node.outputAnchors === 'function') {
            try {
                outputAnchors = node.outputAnchors() || []
            } catch (e) {
                this.logger.warn(`[Flobyte] Error calling outputAnchors() for node ${name}: ${e}`)
            }
        }

        this.logger.info(`[Flobyte] Node ${name} - inputs: ${inputParams.length}, inputAnchors: ${inputAnchors.length}, outputAnchors: ${outputAnchors.length}`)
        if (inputParams.length > 0) {
            this.logger.info(`[Flobyte] Node ${name} first inputParam: ${JSON.stringify(inputParams[0], null, 2)}`)
        }

        return {
            name: name,
            displayName: node.label || name,
            category: node.category || 'Other',
            description: node.description || '',
            icon: node.icon || '',
            version: node.version || '1.0.0',
            inputAnchors: inputAnchors,
            outputAnchors: outputAnchors,
            inputParams: inputParams,
            outputParams: node.outputParams || [],
            credential: node.credential || null,
        }
    }

    /**
     * Get all available credentials
     */
    getAvailableCredentials() {
        return Object.keys(this.nodesPool.componentCredentials).map((credName) => {
            const cred = this.nodesPool.componentCredentials[credName]
            return {
                name: credName,
                displayName: cred.label || credName,
                description: cred.description || '',
                icon: cred.icon || '',
            }
        })
    }
}

