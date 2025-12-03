import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { StatusCodes } from 'http-status-codes'
import { DataSource } from 'typeorm'
import { FlobyteFlowService } from '../services/flobyte-flow-service'
import { FlobyteExecutionService } from '../services/flobyte-execution-service'
import { FlobyteNodesPool } from '../services/flobyte-nodes-pool'
import { FlobyteVariableAnalyzer } from '../services/flobyte-variable-analyzer'
import { ALL_PRINCIPAL_TYPES, Principal } from '@activepieces/shared'
import { appConnectionService } from '../../app-connection/app-connection-service/app-connection-service'

interface FlobyteFlowRequest extends FastifyRequest {
    principal: Principal
}

export class FlobyteController {
    private flowService: FlobyteFlowService
    private executionService: FlobyteExecutionService
    private nodesPool: FlobyteNodesPool
    private appDataSource: DataSource

    constructor(
        flowService: FlobyteFlowService,
        executionService: FlobyteExecutionService,
        nodesPool: FlobyteNodesPool,
        appDataSource: DataSource
    ) {
        this.flowService = flowService
        this.executionService = executionService
        this.nodesPool = nodesPool
        this.appDataSource = appDataSource
    }

    /**
     * Register all Flobyte routes
     */
    registerRoutes(app: FastifyInstance) {
        // Flow CRUD endpoints
        app.post('/v1/flobyte/flows', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { name, flowData, type } = request.body as any
                const projectId = request.principal.projectId

                if (!name || !flowData) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'name and flowData are required',
                    })
                }

                const flow = await this.flowService.create({
                    name,
                    projectId,
                    flowData: typeof flowData === 'string' ? flowData : JSON.stringify(flowData),
                    type,
                })

                return reply.code(StatusCodes.CREATED).send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to create flow',
                })
            }
        })

        app.get('/v1/flobyte/flows', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const projectId = request.principal.projectId
                const flows = await this.flowService.list(projectId)
                return reply.send(flows)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to list flows',
                })
            }
        })

        app.get('/v1/flobyte/flows/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.getById(id, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get flow',
                })
            }
        })

        app.patch('/v1/flobyte/flows/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId
                const updates = request.body as any

                // Convert flowData to string if it's an object
                if (updates.flowData && typeof updates.flowData !== 'string') {
                    updates.flowData = JSON.stringify(updates.flowData)
                }

                const flow = await this.flowService.update(id, projectId, updates)
                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to update flow',
                })
            }
        })

        app.delete('/v1/flobyte/flows/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                await this.flowService.delete(id, projectId)
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete flow',
                })
            }
        })

        // Execution endpoint
        app.post('/v1/flobyte/flows/:id/run', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId
                const incomingInput = request.body as any

                const flow = await this.flowService.getById(id, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                const result = await this.executionService.executeFlow({
                    componentNodes: this.nodesPool.componentNodes,
                    incomingInput: {
                        question: incomingInput?.question || '',
                        history: incomingInput?.history || [],
                        overrideConfig: incomingInput?.overrideConfig || {},
                        streaming: incomingInput?.streaming || false,
                        uploads: incomingInput?.uploads || [],
                        vars: incomingInput?.vars || {},
                    },
                    chatflow: flow,
                    chatId: incomingInput?.chatId || `chat-${Date.now()}`,
                    appDataSource: this.appDataSource,
                    signal: undefined,
                    projectId: request.principal.projectId,
                    platformId: request.principal.platform.id,
                })

                return reply.send(result)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to execute flow',
                })
            }
        })

        // Nodes and credentials endpoints
        app.get('/v1/flobyte/nodes', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const nodes = this.executionService.getAvailableNodes()
                return reply.send(nodes)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get nodes',
                })
            }
        })

        app.get('/v1/flobyte/nodes/:name', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { name } = request.params as { name: string }
                const node = this.executionService.getNodeByName(name)
                if (!node) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Node not found',
                    })
                }
                return reply.send(node)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get node',
                })
            }
        })

        app.get('/v1/flobyte/credentials', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const credentials = this.executionService.getAvailableCredentials()
                return reply.send(credentials)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get credentials',
                })
            }
        })

        // Get Activepieces connections for Flobyte nodes
        app.get('/v1/flobyte/connections', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { pieceName } = request.query as { pieceName?: string }
                const projectId = request.principal.projectId
                const platformId = request.principal.platform.id

                const connections = await appConnectionService(request.log).list({
                    pieceName,
                    displayName: undefined,
                    status: undefined,
                    scope: undefined,
                    platformId,
                    projectId,
                    cursorRequest: null,
                    limit: 1000, // Get all connections
                    externalIds: undefined,
                })

                // Map Activepieces connections to Flobyte credential format
                const mappedConnections = connections.data.map((conn) => ({
                    id: conn.id,
                    externalId: conn.externalId,
                    displayName: conn.displayName,
                    pieceName: conn.pieceName,
                    type: conn.type,
                    status: conn.status,
                    // Don't include sensitive value data in the response
                }))

                return reply.send({
                    data: mappedConnections,
                    next: connections.next,
                    previous: connections.previous,
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get connections',
                })
            }
        })

        // Icon endpoint - serve node icons
        app.get(
            '/v1/flobyte/nodes/:name/icon',
            {
                config: {
                    allowedPrincipals: ALL_PRINCIPAL_TYPES,
                },
            },
            async (request: FlobyteFlowRequest, reply: FastifyReply) => {
                try {
                    const { name } = request.params as { name: string }
                    const node = this.executionService.getNodeByName(name)
                    if (!node || !node.icon) {
                        return reply.code(StatusCodes.NOT_FOUND).send({
                            error: 'Icon not found',
                        })
                    }

                // Check if icon is a file path
                const fs = require('fs')
                const path = require('path')
                
                // If icon is an absolute path, try to read and serve it
                if (node.icon.startsWith('/') || node.icon.includes('node_modules')) {
                    try {
                        const iconPath = node.icon
                        if (fs.existsSync(iconPath)) {
                            const iconBuffer = fs.readFileSync(iconPath)
                            const ext = path.extname(iconPath).toLowerCase()
                            const contentType = ext === '.svg' ? 'image/svg+xml' : 
                                              ext === '.png' ? 'image/png' : 
                                              ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 
                                              'image/png'
                            
                            reply.type(contentType)
                            return reply.send(iconBuffer)
                        }
                    } catch (err) {
                        // Fall through to 404
                    }
                }

                return reply.code(StatusCodes.NOT_FOUND).send({
                    error: 'Icon not found',
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get icon',
                })
            }
        })

        // Get async options for a node parameter (e.g., models, credentials)
        app.post('/v1/flobyte/nodes/:name/options', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const nodeName = (request.params as any).name
                const requestBody = request.body as any
                
                const options = await this.executionService.getNodeAsyncOptions(nodeName, requestBody)
                return reply.send(options)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get node options',
                })
            }
        })

        // Test a single node
        app.post('/v1/flobyte/nodes/:name/test', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const nodeName = (request.params as any).name
                const requestBody = request.body as any
                
                const result = await this.executionService.testNode(nodeName, requestBody, this.appDataSource)
                return reply.send(result)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to test node',
                })
            }
        })

        // Get available variables for a node in a flow
        app.post('/v1/flobyte/flows/:flowId/variables', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId } = request.params as { flowId: string }
                const { nodeId } = request.body as { nodeId: string }
                const projectId = request.principal.projectId

                if (!nodeId) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'nodeId is required',
                    })
                }

                // Get the flow
                const flow = await this.flowService.getById(flowId, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                // Parse flow data
                const flowData = JSON.parse(flow.flowData)
                const nodes = flowData.nodes || []
                const edges = flowData.edges || []

                // Get available variables for this node
                const variables = FlobyteVariableAnalyzer.getAvailableVariables(
                    nodes,
                    edges,
                    nodeId
                )

                return reply.code(StatusCodes.OK).send({
                    variables,
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get available variables',
                })
            }
        })
    }
}

