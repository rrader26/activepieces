import { FastifyInstance, FastifyRequest, FastifyReply, FastifyBaseLogger } from 'fastify'
import { StatusCodes } from 'http-status-codes'
import { DataSource } from 'typeorm'
import { FlobyteFlowService } from '../services/flobyte-flow-service'
import { FlobyteExecutionService } from '../services/flobyte-execution-service'
import { FlobyteNodesPool } from '../services/flobyte-nodes-pool'
import { FlobyteVariableAnalyzer } from '../services/flobyte-variable-analyzer'
import { FlobyteVariableService } from '../services/flobyte-variable-service'
import { FlobyteChatHistoryService } from '../services/flobyte-chat-history-service'
import { FlobyteFlowRunService } from '../services/flobyte-flow-run-service'
import { jobQueue } from '../../workers/queue/job-queue'
import { engineResponseWatcher } from '../../workers/engine-response-watcher'
import { WorkerJobType, ExecuteFlobyteFlowJobData, LATEST_JOB_DATA_SCHEMA_VERSION } from '@activepieces/shared'
import { context, propagation } from '@opentelemetry/api'
import { ALL_PRINCIPAL_TYPES, Principal, FlowTriggerType, apId, TriggerTestStrategy, flowOperations, FlowOperationType } from '@activepieces/shared'
import { appConnectionService } from '../../app-connection/app-connection-service/app-connection-service'
import { flowService } from '../../flows/flow/flow.service'
import { flowVersionService } from '../../flows/flow-version/flow-version.service'
import { testTriggerService } from '../../trigger/test-trigger/test-trigger-service'
import { customAuditLogService } from '../../custom-features/audit-logs/custom-audit-log-service'
import { CustomAuditEventName } from '../../custom-features/audit-logs/custom-audit-log-types'

interface FlobyteFlowRequest extends FastifyRequest {
    principal: Principal
}

export class FlobyteController {
    private flowService: FlobyteFlowService
    private executionService: FlobyteExecutionService
    private nodesPool: FlobyteNodesPool
    private variableService: FlobyteVariableService
    private chatHistoryService: FlobyteChatHistoryService
    private flowRunService: FlobyteFlowRunService
    private appDataSource: DataSource
    private app: FastifyInstance | null = null
    private logger: FastifyBaseLogger

    constructor(
        flowService: FlobyteFlowService,
        executionService: FlobyteExecutionService,
        nodesPool: FlobyteNodesPool,
        appDataSource: DataSource,
        variableService: FlobyteVariableService,
        chatHistoryService: FlobyteChatHistoryService,
        flowRunService: FlobyteFlowRunService,
        logger: FastifyBaseLogger
    ) {
        this.flowService = flowService
        this.executionService = executionService
        this.nodesPool = nodesPool
        this.variableService = variableService
        this.chatHistoryService = chatHistoryService
        this.flowRunService = flowRunService
        this.appDataSource = appDataSource
        this.logger = logger
    }

    /**
     * Register all Flobyte routes
     */
    registerRoutes(app: FastifyInstance) {
        this.app = app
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

                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_CREATED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        flowType: flow.type,
                        activepiecesFlowId: flow.activepiecesFlowId,
                    },
                }, this.logger)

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

                const flowBefore = await this.flowService.getById(id, projectId)
                const flow = await this.flowService.update(id, projectId, updates)
                
                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_UPDATED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        oldValues: flowBefore ? {
                            name: flowBefore.name,
                            state: flowBefore.state,
                            deployed: flowBefore.deployed,
                        } : {},
                        newValues: {
                            name: flow.name,
                            state: flow.state,
                            deployed: flow.deployed,
                        },
                    },
                }, this.logger)
                
                // Update corresponding Activepieces flow name if it exists and name changed
                if (flow.activepiecesFlowId && updates.name) {
                    try {
                        const flowRepo = require('../../flows/flow/flow.repo').flowRepo()
                        const flowVersionRepo = require('../../flows/flow-version/flow-version.repo').flowVersionRepo()
                        const apFlow = await flowRepo.findOne({ where: { id: flow.activepiecesFlowId, projectId } })
                        if (apFlow) {
                            // Update the flow version display name
                            const latestVersion = await flowVersionRepo.findOne({
                                where: { flowId: flow.activepiecesFlowId },
                                order: { created: 'DESC' },
                            })
                            if (latestVersion) {
                                latestVersion.displayName = updates.name
                                await flowVersionRepo.save(latestVersion)
                            }
                        }
                    } catch (error: any) {
                        // Log but don't fail the update
                        request.log.warn(error, `[Flobyte] Failed to update Activepieces flow name for ${flow.activepiecesFlowId}`)
                    }
                }
                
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

                const flowBefore = await this.flowService.getById(id, projectId)
                await this.flowService.delete(id, projectId)
                
                // Log audit event
                if (flowBefore) {
                    await customAuditLogService.logFromRequest(request, {
                        action: CustomAuditEventName.FLOBYTE_FLOW_DELETED,
                        resource: 'flobyte.flow',
                        resourceId: id,
                        data: {
                            resourceName: flowBefore.name,
                            flowType: flowBefore.type,
                            activepiecesFlowId: flowBefore.activepiecesFlowId,
                        },
                    }, this.logger)
                }
                
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete flow',
                })
            }
        })

        // Flow Run endpoints - register before more specific flow routes
        app.get('/v1/flobyte/flow-runs', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                if (!this.flowRunService) {
                    return reply.code(StatusCodes.SERVICE_UNAVAILABLE).send({
                        error: 'Flow run service not initialized',
                    })
                }

                const projectId = request.principal.projectId
                const { flowId, status, limit, cursor } = request.query as {
                    flowId?: string
                    status?: string
                    limit?: string
                    cursor?: string
                }

                const result = await this.flowRunService.list({
                    projectId,
                    flowId,
                    status: status as any,
                    limit: limit ? parseInt(limit, 10) : undefined,
                    cursor,
                })

                return reply.send(result)
            } catch (error: any) {
                app.log.error(`[Flobyte] Error listing flow runs: ${error.message}`, error)
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to list flow runs',
                })
            }
        })

        app.get('/v1/flobyte/flow-runs/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                if (!this.flowRunService) {
                    return reply.code(StatusCodes.SERVICE_UNAVAILABLE).send({
                        error: 'Flow run service not initialized',
                    })
                }

                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const run = await this.flowRunService.getById(id, projectId)
                if (!run) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow run not found',
                    })
                }

                return reply.send(run)
            } catch (error: any) {
                app.log.error(`[Flobyte] Error getting flow run: ${error.message}`, error)
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get flow run',
                })
            }
        })

        app.get('/v1/flobyte/flows/:id/statistics', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                if (!this.flowRunService) {
                    return reply.code(StatusCodes.SERVICE_UNAVAILABLE).send({
                        error: 'Flow run service not initialized',
                    })
                }

                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const stats = await this.flowRunService.getFlowStatistics(id, projectId)
                return reply.send(stats)
            } catch (error: any) {
                app.log.error(`[Flobyte] Error getting flow statistics: ${error.message}`, error)
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get flow statistics',
                })
            }
        })

        app.delete('/v1/flobyte/flow-runs/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                if (!this.flowRunService) {
                    return reply.code(StatusCodes.SERVICE_UNAVAILABLE).send({
                        error: 'Flow run service not initialized',
                    })
                }

                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const runBefore = await this.flowRunService.getById(id, projectId)
                await this.flowRunService.delete(id, projectId)
                
                // Log audit event
                if (runBefore) {
                    await customAuditLogService.logFromRequest(request, {
                        action: CustomAuditEventName.FLOBYTE_FLOW_RUN_DELETED,
                        resource: 'flobyte.flow.run',
                        resourceId: id,
                        data: {
                            flowId: runBefore.flowId,
                            status: runBefore.status,
                            duration: runBefore.duration,
                        },
                    }, this.logger)
                }
                
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                app.log.error(`[Flobyte] Error deleting flow run: ${error.message}`, error)
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete flow run',
                })
            }
        })

        // Publish/Unpublish endpoints
        app.post('/v1/flobyte/flows/:id/publish', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.publish(id, projectId)
                
                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_PUBLISHED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        flowType: flow.type,
                    },
                }, this.logger)
                
                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to publish flow',
                })
            }
        })

        app.post('/v1/flobyte/flows/:id/unpublish', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.unpublish(id, projectId)
                
                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_UNPUBLISHED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        flowType: flow.type,
                    },
                }, this.logger)
                
                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to unpublish flow',
                })
            }
        })

        // Execution endpoint (non-streaming) - queues to worker
        app.post('/v1/flobyte/flows/:id/run', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId
                const platformId = request.principal.platform.id
                const incomingInput = request.body as any
                const async = incomingInput?.async === true // Default to sync (false) for immediate feedback

                const flow = await this.flowService.getById(id, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                // Prepare incoming input
                const preparedInput = {
                    question: incomingInput?.question || '',
                    history: incomingInput?.history || [],
                    overrideConfig: incomingInput?.overrideConfig || {},
                    streaming: false,
                    uploads: incomingInput?.uploads || [],
                    vars: incomingInput?.vars || {},
                }

                // If async, queue job and return immediately
                if (async) {
                    const traceContext: Record<string, string> = {}
                    propagation.inject(context.active(), traceContext)

                    await jobQueue(request.log).add({
                        id: `flobyte-${id}-${Date.now()}`,
                        type: 'ONE_TIME' as any,
                        data: {
                            schemaVersion: LATEST_JOB_DATA_SCHEMA_VERSION,
                            projectId,
                            platformId,
                            flowId: id,
                            jobType: WorkerJobType.EXECUTE_FLOBYTE_FLOW,
                            incomingInput: preparedInput,
                            chatId: incomingInput?.chatId || `chat-${Date.now()}`,
                            synchronousHandlerId: null,
                            httpRequestId: undefined,
                            streaming: false,
                            traceContext,
                        } as ExecuteFlobyteFlowJobData,
                    })

                    return reply.send({
                        success: true,
                        message: 'Flow execution queued',
                    })
                }

                // If sync, execute directly in API for real-time WebSocket updates
                // This allows visual indicators to work properly
                request.log.info(`[Flobyte] Executing flow ${id} synchronously in API for real-time updates`)

                // Get socket.io server from app instance for WebSocket updates
                const socketServer = (this.app as any)?.io || null
                
                // Execute directly in API (not worker) so we can use socket server for visual updates
                const result = await this.executionService.executeFlow({
                    componentNodes: this.nodesPool.componentNodes,
                    incomingInput: preparedInput,
                    chatflow: flow,
                    chatId: incomingInput?.chatId || `chat-${Date.now()}`,
                    appDataSource: this.appDataSource,
                    signal: undefined,
                    projectId: projectId,
                    platformId: platformId,
                    activepiecesFlowId: flow.activepiecesFlowId,
                    socketServer: socketServer, // Pass socket server for WebSocket updates
                    streaming: false,
                })

                request.log.info(`[Flobyte] Execution completed`)
                return reply.send({
                    result: result.result || result,
                    chatId: result.chatId,
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to execute flow',
                })
            }
        })

        // Streaming execution endpoint (SSE)
        app.post('/v1/flobyte/flows/:id/stream', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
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

                // Set up SSE headers
                reply.raw.setHeader('Content-Type', 'text/event-stream')
                reply.raw.setHeader('Cache-Control', 'no-cache')
                reply.raw.setHeader('Connection', 'keep-alive')
                reply.raw.setHeader('X-Accel-Buffering', 'no') // Disable nginx buffering

                // Send initial connection message
                reply.raw.write('data: {"type":"connection","status":"connected"}\n\n')

                // Get socket.io server from app instance
                const socketServer = (this.app as any)?.io || null

                // Execute flow with streaming
                try {
                    const result = await this.executionService.executeFlow({
                        componentNodes: this.nodesPool.componentNodes,
                        incomingInput: {
                            question: incomingInput?.question || '',
                            history: incomingInput?.history || [],
                            overrideConfig: incomingInput?.overrideConfig || {},
                            streaming: true,
                            uploads: incomingInput?.uploads || [],
                            vars: incomingInput?.vars || {},
                        },
                        chatflow: flow,
                        chatId: incomingInput?.chatId || `chat-${Date.now()}`,
                        appDataSource: this.appDataSource,
                        signal: undefined,
                        projectId: request.principal.projectId,
                        platformId: request.principal.platform.id,
                        activepiecesFlowId: flow.activepiecesFlowId,
                        socketServer: socketServer,
                        streamCallback: (chunk: any) => {
                            // Send streaming chunk via SSE
                            if (reply.raw.writable && !reply.raw.destroyed) {
                                reply.raw.write(`data: ${JSON.stringify({ type: 'chunk', data: chunk })}\n\n`)
                            }
                        },
                    })

                    // Send final result
                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.write(`data: ${JSON.stringify({ type: 'result', data: result })}\n\n`)
                        reply.raw.write('data: {"type":"done"}\n\n')
                    }
                } catch (error: any) {
                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`)
                    }
                } finally {
                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.end()
                    }
                }

                return reply
            } catch (error: any) {
                if (!reply.raw.headersSent) {
                    return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                        error: error.message || 'Failed to execute flow',
                    })
                }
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
        app.post('/v1/flobyte/flows/:flowId/variables/available', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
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

        // Test Activepieces trigger from Flobyte node
        app.post('/v1/flobyte/triggers/test', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            const { pieceName, pieceVersion, triggerName, inputs, testStrategy } = (request.body as any) || {}
            const projectId = request.principal.projectId

            try {
                if (!pieceName || !pieceVersion || !triggerName) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'pieceName, pieceVersion, and triggerName are required',
                    })
                }

                // Create a temporary Activepieces flow for testing
                const tempFlow = await flowService(request.log).create({
                    projectId,
                    request: {
                        projectId,
                        displayName: `Temp Flow for Testing ${triggerName}`,
                        folderId: undefined,
                        folderName: undefined,
                        metadata: {},
                    },
                })

                try {
                    // Get platformId for validation
                    const platformId = request.principal.platform.id

                    // Create a trigger configuration from the Flobyte node data
                    const triggerRequest = {
                        type: FlowTriggerType.PIECE,
                        name: 'trigger',
                        displayName: triggerName,
                        settings: {
                            pieceName,
                            pieceVersion,
                            triggerName,
                            input: inputs || {},
                            propertySettings: {} as Record<string, any>, // Empty propertySettings is valid
                        },
                        valid: false, // Will be validated by applyOperation
                    }

                    request.log.info({
                        pieceName,
                        pieceVersion,
                        triggerName,
                        inputsKeys: Object.keys(inputs || {}),
                        existingTriggerType: tempFlow.version.trigger?.type,
                        existingTriggerName: tempFlow.version.trigger?.name,
                        hasTriggersArray: !!tempFlow.version.triggers,
                        triggersCount: tempFlow.version.triggers?.length ?? 0,
                    }, '[Flobyte] Creating trigger for testing')

                    // If there's an empty trigger, we need to replace it rather than add a new one
                    // Check if the primary trigger is empty
                    const hasEmptyTrigger = tempFlow.version.trigger?.type === FlowTriggerType.EMPTY
                    const existingTriggerName = tempFlow.version.trigger?.name || 'trigger'
                    
                    // Use UPDATE_TRIGGER if we have an empty trigger to replace it
                    // Otherwise use ADD_TRIGGER to add a new trigger
                    const operationType = hasEmptyTrigger 
                        ? FlowOperationType.UPDATE_TRIGGER
                        : FlowOperationType.ADD_TRIGGER
                    
                    // If updating, ensure the trigger name matches the existing one
                    if (hasEmptyTrigger && triggerRequest.name !== existingTriggerName) {
                        triggerRequest.name = existingTriggerName
                    }

                    // Update or add the trigger to the flow version using flowVersionService.applyOperation
                    // This ensures proper validation, side effects, and processing
                    const updatedVersion = await flowVersionService(request.log).applyOperation({
                        flowVersion: tempFlow.version,
                        projectId,
                        userId: request.principal.id,
                        userOperation: {
                            type: operationType,
                            request: triggerRequest,
                        },
                        platformId,
                    })

                    request.log.info({
                        flowVersionId: updatedVersion.id,
                        triggerValid: updatedVersion.trigger?.valid,
                        triggerType: updatedVersion.trigger?.type,
                        triggerName: updatedVersion.trigger?.name,
                        triggersCount: updatedVersion.triggers?.length ?? 0,
                        triggerNames: updatedVersion.triggers?.map((t: any) => t.name) ?? [],
                    }, '[Flobyte] Trigger added to flow version')

                    // Test the trigger
                    const testResult = await testTriggerService(request.log).test({
                        flowId: tempFlow.id,
                        flowVersionId: updatedVersion.id,
                        projectId,
                        testStrategy: testStrategy || TriggerTestStrategy.SIMULATION,
                    })

                    // Get trigger events if available
                    const triggerEventService = require('../../trigger/trigger-events/trigger-event.service').triggerEventService(request.log)
                    const events = await triggerEventService.list({
                        projectId,
                        flow: {
                            ...tempFlow,
                            version: updatedVersion,
                        },
                        cursor: null,
                        limit: 10,
                    })

                    // Clean up temporary flow
                    const flowRepo = require('../../flows/flow/flow.repo').flowRepo()
                    await flowRepo.delete({ id: tempFlow.id })

                    return reply.code(StatusCodes.OK).send({
                        success: true,
                        output: events.data || [],
                        events: events.data || [],
                    })
                } catch (testError: any) {
                    // Clean up on error
                    try {
                        const flowRepo = require('../../flows/flow/flow.repo').flowRepo()
                        await flowRepo.delete({ id: tempFlow.id })
                    } catch (cleanupError) {
                        // Ignore cleanup errors
                    }
                    throw testError
                }
            } catch (error: any) {
                request.log.error({
                    error: error.message,
                    stack: error.stack,
                    pieceName,
                    pieceVersion,
                    triggerName,
                }, '[Flobyte] Error testing trigger')
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    success: false,
                    error: error.message || 'Failed to test trigger',
                    details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
                })
            }
        })

        // ========== Flow Variables ==========

        // List flow variables
        app.get('/v1/flobyte/flows/:flowId/variables', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId } = request.params as { flowId: string }
                const projectId = request.principal.projectId

                const variables = await this.variableService.getFlowVariables(flowId, projectId)
                return reply.send(variables)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to list flow variables',
                })
            }
        })

        // Create flow variable
        app.post('/v1/flobyte/flows/:flowId/variables', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId } = request.params as { flowId: string }
                const projectId = request.principal.projectId
                const { name, value, type, description } = request.body as any

                if (!name || value === undefined || !type) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'name, value, and type are required',
                    })
                }

                const variable = await this.variableService.createFlowVariable({
                    flowId,
                    projectId,
                    name,
                    value: typeof value === 'string' ? value : JSON.stringify(value),
                    type,
                    description,
                })

                return reply.code(StatusCodes.CREATED).send(variable)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to create flow variable',
                })
            }
        })

        // Update flow variable
        app.patch('/v1/flobyte/flows/:flowId/variables/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId, id } = request.params as { flowId: string; id: string }
                const projectId = request.principal.projectId
                const updates = request.body as any

                if (updates.value !== undefined && typeof updates.value !== 'string') {
                    updates.value = JSON.stringify(updates.value)
                }

                const variable = await this.variableService.updateFlowVariable(id, flowId, projectId, updates)
                return reply.send(variable)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to update flow variable',
                })
            }
        })

        // Delete flow variable
        app.delete('/v1/flobyte/flows/:flowId/variables/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId, id } = request.params as { flowId: string; id: string }
                const projectId = request.principal.projectId

                await this.variableService.deleteFlowVariable(id, flowId, projectId)
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete flow variable',
                })
            }
        })

        // ========== Global Variables ==========

        // List global variables
        app.get('/v1/flobyte/variables/global', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const projectId = request.principal.projectId
                const variables = await this.variableService.getGlobalVariables(projectId)
                return reply.send(variables)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to list global variables',
                })
            }
        })

        // Create global variable
        app.post('/v1/flobyte/variables/global', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const projectId = request.principal.projectId
                const { name, value, type, description } = request.body as any

                if (!name || value === undefined || !type) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'name, value, and type are required',
                    })
                }

                const variable = await this.variableService.createGlobalVariable({
                    projectId,
                    name,
                    value: typeof value === 'string' ? value : JSON.stringify(value),
                    type,
                    description,
                })

                return reply.code(StatusCodes.CREATED).send(variable)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to create global variable',
                })
            }
        })

        // Update global variable
        app.patch('/v1/flobyte/variables/global/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId
                const updates = request.body as any

                if (updates.value !== undefined && typeof updates.value !== 'string') {
                    updates.value = JSON.stringify(updates.value)
                }

                const variable = await this.variableService.updateGlobalVariable(id, projectId, updates)
                return reply.send(variable)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to update global variable',
                })
            }
        })

        // Delete global variable
        app.delete('/v1/flobyte/variables/global/:id', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                await this.variableService.deleteGlobalVariable(id, projectId)
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete global variable',
                })
            }
        })

        // ========== Chat History ==========

        // Get chat history
        app.get('/v1/flobyte/flows/:flowId/chats/:chatId/history', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId, chatId } = request.params as { flowId: string; chatId: string }
                const projectId = request.principal.projectId
                const query = request.query as { limit?: string }
                const limit = query?.limit ? parseInt(query.limit) : undefined

                const history = await this.chatHistoryService.getChatHistory(flowId, chatId, projectId, limit)
                return reply.send(history)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get chat history',
                })
            }
        })

        // Get chat history formatted for LLM
        app.get('/v1/flobyte/flows/:flowId/chats/:chatId/history/llm', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId, chatId } = request.params as { flowId: string; chatId: string }
                const projectId = request.principal.projectId
                const query = request.query as { limit?: string }
                const limit = query?.limit ? parseInt(query.limit) : undefined

                const history = await this.chatHistoryService.getChatHistoryForLLM(flowId, chatId, projectId, limit)
                return reply.send(history)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get chat history',
                })
            }
        })

        // Delete chat history
        app.delete('/v1/flobyte/flows/:flowId/chats/:chatId/history', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId, chatId } = request.params as { flowId: string; chatId: string }
                const projectId = request.principal.projectId

                await this.chatHistoryService.deleteChatHistory(flowId, chatId, projectId)
                return reply.code(StatusCodes.NO_CONTENT).send()
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to delete chat history',
                })
            }
        })

        // Get all chat IDs for a flow
        app.get('/v1/flobyte/flows/:flowId/chats', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { flowId } = request.params as { flowId: string }
                const projectId = request.principal.projectId

                const chatIds = await this.chatHistoryService.getChatIdsForFlow(flowId, projectId)
                return reply.send({ chatIds })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get chat IDs',
                })
            }
        })

        // ========== Flow Deployment ==========

        // Deploy flow
        app.post('/v1/flobyte/flows/:id/deploy', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.update(id, projectId, { deployed: true })
                
                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_DEPLOYED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        flowType: flow.type,
                    },
                }, this.logger)
                
                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to deploy flow',
                })
            }
        })

        // Undeploy flow
        app.post('/v1/flobyte/flows/:id/undeploy', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.update(id, projectId, { deployed: false })
                
                // Log audit event
                await customAuditLogService.logFromRequest(request, {
                    action: CustomAuditEventName.FLOBYTE_FLOW_UNDEPLOYED,
                    resource: 'flobyte.flow',
                    resourceId: flow.id,
                    data: {
                        resourceName: flow.name,
                        flowType: flow.type,
                    },
                }, this.logger)
                
                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to undeploy flow',
                })
            }
        })

        // ========== Public API Endpoints (No Auth Required) ==========

        // Public chat endpoint for deployed flows
        app.post('/public/api/v1/flobyte/flows/:id/chat', async (request: FastifyRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const incomingInput = request.body as any

                // Get flow without projectId check (public endpoint)
                const flow = await this.flowService.getById(id, '') // Empty projectId for public access
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                // Check if flow is deployed and public
                if (!flow.deployed || !flow.isPublic) {
                    return reply.code(StatusCodes.FORBIDDEN).send({
                        error: 'Flow is not publicly available',
                    })
                }

                // Execute flow (no authentication required)
                const socketServer = (this.app as any)?.io || null
                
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
                    projectId: flow.projectId, // Use flow's projectId
                    platformId: '', // Public flows don't have platform context
                    activepiecesFlowId: flow.activepiecesFlowId,
                    socketServer: socketServer,
                })

                return reply.send(result)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to execute flow',
                })
            }
        })

        // Public streaming chat endpoint
        app.post('/public/api/v1/flobyte/flows/:id/chat/stream', async (request: FastifyRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const incomingInput = request.body as any

                // Get flow without projectId check (public endpoint)
                const flow = await this.flowService.getById(id, '')
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                // Check if flow is deployed and public
                if (!flow.deployed || !flow.isPublic) {
                    return reply.code(StatusCodes.FORBIDDEN).send({
                        error: 'Flow is not publicly available',
                    })
                }

                // Set up SSE headers
                reply.raw.setHeader('Content-Type', 'text/event-stream')
                reply.raw.setHeader('Cache-Control', 'no-cache')
                reply.raw.setHeader('Connection', 'keep-alive')
                reply.raw.setHeader('X-Accel-Buffering', 'no')

                reply.raw.write('data: {"type":"connection","status":"connected"}\n\n')

                const socketServer = (this.app as any)?.io || null

                try {
                    const result = await this.executionService.executeFlow({
                        componentNodes: this.nodesPool.componentNodes,
                        incomingInput: {
                            question: incomingInput?.question || '',
                            history: incomingInput?.history || [],
                            overrideConfig: incomingInput?.overrideConfig || {},
                            streaming: true,
                            uploads: incomingInput?.uploads || [],
                            vars: incomingInput?.vars || {},
                        },
                        chatflow: flow,
                        chatId: incomingInput?.chatId || `chat-${Date.now()}`,
                        appDataSource: this.appDataSource,
                        signal: undefined,
                        projectId: flow.projectId,
                        platformId: '',
                        activepiecesFlowId: flow.activepiecesFlowId,
                        socketServer: socketServer,
                        streamCallback: (chunk: any) => {
                            if (reply.raw.writable && !reply.raw.destroyed) {
                                reply.raw.write(`data: ${JSON.stringify({ type: 'chunk', data: chunk })}\n\n`)
                            }
                        },
                    })

                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.write(`data: ${JSON.stringify({ type: 'result', data: result })}\n\n`)
                        reply.raw.write('data: {"type":"done"}\n\n')
                    }
                } catch (error: any) {
                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`)
                    }
                } finally {
                    if (reply.raw.writable && !reply.raw.destroyed) {
                        reply.raw.end()
                    }
                }

                return reply
            } catch (error: any) {
                if (!reply.raw.headersSent) {
                    return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                        error: error.message || 'Failed to execute flow',
                    })
                }
            }
        })

        // Public flow status endpoint
        app.get('/public/api/v1/flobyte/flows/:id/status', async (request: FastifyRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }

                const flow = await this.flowService.getById(id, '')
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                return reply.send({
                    id: flow.id,
                    name: flow.name,
                    deployed: flow.deployed || false,
                    isPublic: flow.isPublic || false,
                    status: flow.deployed && flow.isPublic ? 'active' : 'inactive',
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get flow status',
                })
            }
        })

        // ========== Chatbot Embedding ==========

        // Get embed code for chatbot
        app.get('/v1/flobyte/flows/:id/embed', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.getById(id, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                if (!flow.deployed || !flow.isPublic) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'Flow must be deployed and public to generate embed code',
                    })
                }

                const baseUrl = request.headers.host || 'localhost:4200'
                const protocol = request.headers['x-forwarded-proto'] || 'http'
                const fullUrl = `${protocol}://${baseUrl}`

                const embedCode = `
<!-- Flobyte Chatbot Embed -->
<div id="flobyte-chatbot-${flow.id}"></div>
<script>
  (function() {
    const script = document.createElement('script');
    script.src = '${fullUrl}/api/v1/flobyte/embed.js';
    script.setAttribute('data-flow-id', '${flow.id}');
    script.setAttribute('data-api-url', '${fullUrl}/api/v1');
    ${flow.chatbotConfig ? `script.setAttribute('data-config', '${flow.chatbotConfig}');` : ''}
    document.head.appendChild(script);
  })();
</script>
<!-- End Flobyte Chatbot Embed -->
                `.trim()

                return reply.send({
                    embedCode,
                    iframeUrl: `${fullUrl}/public/flobyte/chatbot/${flow.id}`,
                })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to generate embed code',
                })
            }
        })

        // ========== Follow-up Prompts ==========

        // Get follow-up prompts for a flow
        app.get('/v1/flobyte/flows/:id/follow-up-prompts', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId

                const flow = await this.flowService.getById(id, projectId)
                if (!flow) {
                    return reply.code(StatusCodes.NOT_FOUND).send({
                        error: 'Flow not found',
                    })
                }

                const prompts = flow.followUpPrompts ? JSON.parse(flow.followUpPrompts) : []
                return reply.send({ prompts })
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to get follow-up prompts',
                })
            }
        })

        // Update follow-up prompts
        app.post('/v1/flobyte/flows/:id/follow-up-prompts', async (request: FlobyteFlowRequest, reply: FastifyReply) => {
            try {
                const { id } = request.params as { id: string }
                const projectId = request.principal.projectId
                const { prompts } = request.body as { prompts: string[] }

                if (!Array.isArray(prompts)) {
                    return reply.code(StatusCodes.BAD_REQUEST).send({
                        error: 'prompts must be an array',
                    })
                }

                const flow = await this.flowService.update(id, projectId, {
                    followUpPrompts: JSON.stringify(prompts),
                })

                return reply.send(flow)
            } catch (error: any) {
                return reply.code(StatusCodes.INTERNAL_SERVER_ERROR).send({
                    error: error.message || 'Failed to update follow-up prompts',
                })
            }
        })
    }
}

