import { FastifyBaseLogger } from 'fastify'
import { DataSource } from 'typeorm'
import { FlobyteNodesPool } from './flobyte-nodes-pool'
import { FlobyteDataStream } from './flobyte-data-stream'
import { FlobyteVariableResolver } from './flobyte-variable-resolver'
import { IExecuteFlowParams, IReactFlowObject, IReactFlowNode, IReactFlowEdge, IncomingInput } from './flobyte-interfaces'
import { FlobyteFlow } from '../entities/flobyte-flow.entity'
import { appConnectionService } from '../../app-connection/app-connection-service/app-connection-service'

export class FlobyteExecutionService {
    private nodesPool: FlobyteNodesPool
    private logger: FastifyBaseLogger
    private appDataSource: DataSource
    private projectId: string = ''
    private platformId: string = ''

    constructor(nodesPool: FlobyteNodesPool, logger: FastifyBaseLogger, appDataSource: DataSource) {
        this.nodesPool = nodesPool
        this.logger = logger
        this.appDataSource = appDataSource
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
    async executeFlow(params: IExecuteFlowParams & { projectId?: string; platformId?: string }): Promise<any> {
        try {
            const { chatflow, incomingInput, chatId, projectId, platformId } = params
            this.projectId = projectId || ''
            this.platformId = platformId || ''

            // Parse flow data
            const flowData: IReactFlowObject = JSON.parse(chatflow.flowData)
            const nodes = flowData.nodes || []
            const edges = flowData.edges || []

            this.logger.info(`[Flobyte] Executing flow ${chatflow.id} with ${nodes.length} nodes`)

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
                const inputData = await this.getNodeInputData(currentNode, edges, dataStream, incomingInput)

                // Execute the node
                try {
                    const nodeResult = await this.executeNode(currentNode, inputData, chatId || 'default-chat-id')
                    executedNodes.set(currentNode.id, nodeResult)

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
                    this.logger.error(`[Flobyte] Error executing node ${currentNode.id}: ${error.message}`)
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

            return {
                result: finalResult,
                chatId: chatId || 'temp-chat-id',
            }
        } catch (error: any) {
            this.logger.error(`[Flobyte] Error executing flow: ${error.message}`)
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
        incomingInput: IncomingInput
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

        // Create variable resolver and resolve all variables in input data
        const resolver = new FlobyteVariableResolver(dataStream, this.logger as any, incomingData)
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
    private async executeNode(node: IReactFlowNode, inputData: any, chatId: string): Promise<any> {
        const nodeName = node.data?.name
        if (!nodeName) {
            throw new Error(`Node ${node.id} has no name`)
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

        const nodeData: any = {
            id: `test-${Date.now()}`,
            name: nodeName,
            label: node.label || nodeName,
            type: node.type || '',
            category: node.category || '',
            inputs: requestBody.inputs || {},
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

