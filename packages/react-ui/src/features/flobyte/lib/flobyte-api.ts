import { api } from '@/lib/api'

export enum FlobyteFlowState {
    DRAFT = 'DRAFT',
    PUBLISHED = 'PUBLISHED',
}

export interface FlobyteFlow {
    id: string
    name: string
    projectId: string
    flowData: string
    state: FlobyteFlowState
    publishedVersionId?: string
    deployed?: boolean
    isPublic?: boolean
    chatbotConfig?: string
    apiConfig?: string
    speechToText?: string
    textToSpeech?: string
    followUpPrompts?: string
    category?: string
    type?: string
    created: string
    updated: string
}

export interface CreateFlobyteFlowRequest {
    name: string
    flowData: string | object
    type?: string
}

export interface UpdateFlobyteFlowRequest {
    name?: string
    flowData?: string | object
    deployed?: boolean
    isPublic?: boolean
    chatbotConfig?: string
    apiConfig?: string
    speechToText?: string
    textToSpeech?: string
    followUpPrompts?: string
    category?: string
    type?: string
}

export interface FlobyteNode {
    name: string
    displayName: string
    category: string
    description: string
    icon: string
}

export interface FlobyteCredential {
    name: string
    displayName: string
    description: string
    icon: string
}

export interface ExecuteFlowRequest {
    question?: string
    history?: Array<{ role: string; content: string }>
    overrideConfig?: Record<string, any>
    streaming?: boolean
    async?: boolean // Whether to execute asynchronously (default: false for sync execution)
    uploads?: any[]
    vars?: Record<string, any>
    chatId?: string
}

export const flobyteApi = {
    /**
     * List all Flobyte flows for the current project
     */
    listFlows: async (): Promise<FlobyteFlow[]> => {
        return api.get<FlobyteFlow[]>('/v1/flobyte/flows')
    },

    /**
     * Get a specific Flobyte flow by ID
     */
    getFlow: async (id: string): Promise<FlobyteFlow> => {
        return api.get<FlobyteFlow>(`/v1/flobyte/flows/${id}`)
    },

    /**
     * Create a new Flobyte flow
     */
    createFlow: async (request: CreateFlobyteFlowRequest): Promise<FlobyteFlow> => {
        return api.post<FlobyteFlow>('/v1/flobyte/flows', {
            ...request,
            flowData: typeof request.flowData === 'string' 
                ? request.flowData 
                : JSON.stringify(request.flowData),
        })
    },

    /**
     * Update a Flobyte flow
     */
    updateFlow: async (id: string, request: UpdateFlobyteFlowRequest): Promise<FlobyteFlow> => {
        return api.patch<FlobyteFlow>(`/v1/flobyte/flows/${id}`, {
            ...request,
            flowData: request.flowData 
                ? (typeof request.flowData === 'string' 
                    ? request.flowData 
                    : JSON.stringify(request.flowData))
                : undefined,
        })
    },

    /**
     * Delete a Flobyte flow
     */
    deleteFlow: async (id: string): Promise<void> => {
        return api.delete(`/v1/flobyte/flows/${id}`)
    },

    /**
     * Execute a Flobyte flow
     */
    executeFlow: async (id: string, request: ExecuteFlowRequest): Promise<any> => {
        return api.post(`/v1/flobyte/flows/${id}/run`, request)
    },

    /**
     * Get available nodes
     */
    getNodes: async (): Promise<FlobyteNode[]> => {
        return api.get<FlobyteNode[]>('/v1/flobyte/nodes')
    },

    /**
     * Get a specific node by name (with full details)
     */
    getNode: async (name: string): Promise<any> => {
        return api.get(`/v1/flobyte/nodes/${name}`)
    },

    /**
     * Get available credentials
     */
    getCredentials: async (): Promise<FlobyteCredential[]> => {
        return api.get<FlobyteCredential[]>('/v1/flobyte/credentials')
    },

    /**
     * Get async options for a node parameter (e.g., models, credentials)
     */
    getNodeOptions: async (nodeName: string, request: {
        loadMethod: string
        nodeData?: any
        previousNodes?: any[]
        currentNode?: any
        searchOptions?: any
    }): Promise<Array<{ label: string; value: string }>> => {
        return api.post<Array<{ label: string; value: string }>>(`/v1/flobyte/nodes/${nodeName}/options`, request)
    },

    /**
     * Test a single node
     */
    testNode: async (nodeName: string, request: {
        inputs: Record<string, any>
        credentials?: Record<string, any>
    }): Promise<{ success: boolean; output?: any; error?: string }> => {
        return api.post(`/v1/flobyte/nodes/${nodeName}/test`, request)
    },

    /**
     * Get available variables for a node in a flow
     */
    getAvailableVariables: async (flowId: string, nodeId: string): Promise<Array<{
        nodeId: string
        nodeName: string
        nodeLabel: string
        variablePath: string
        displayPath: string
        type?: string
        description?: string
    }>> => {
        // For new flows, return empty array since there's no flow data yet
        if (!flowId || flowId === 'new' || !nodeId) {
            return []
        }
        try {
            interface VariablesResponse {
                variables: Array<{
                    nodeId: string
                    nodeName: string
                    nodeLabel: string
                    variablePath: string
                    displayPath: string
                    type?: string
                    description?: string
                }>
            }
            const response = await api.post<VariablesResponse>(`/v1/flobyte/flows/${flowId}/variables/available`, { nodeId })
            return response.variables || []
        } catch (error) {
            // If flow doesn't exist yet, return empty array
            console.warn('[FlobyteAPI] Failed to get variables:', error)
            return []
        }
    },

    /**
     * Test an Activepieces trigger from Flobyte node configuration
     */
    testActivepiecesTrigger: async (request: {
        pieceName: string
        pieceVersion: string
        triggerName: string
        inputs: Record<string, any>
        testStrategy?: string
    }): Promise<{ success: boolean; output?: any[]; events?: any[]; error?: string }> => {
        return api.post(`/v1/flobyte/triggers/test`, request)
    },

    /**
     * Get Activepieces connections for Flobyte nodes
     */
    getConnections: async (pieceName?: string): Promise<Array<{
        id: string
        externalId: string
        displayName: string
        pieceName: string
        type: string
        status: string
    }>> => {
        interface ConnectionsResponse {
            data: Array<{
                id: string
                externalId: string
                displayName: string
                pieceName: string
                type: string
                status: string
            }>
            next: string | null
            previous: string | null
        }
        const response = await api.get<ConnectionsResponse>('/v1/flobyte/connections', { pieceName })
        return response.data
    },

    /**
     * Publish a Flobyte flow
     */
    publishFlow: async (id: string): Promise<FlobyteFlow> => {
        return api.post<FlobyteFlow>(`/v1/flobyte/flows/${id}/publish`)
    },

    /**
     * Unpublish a Flobyte flow
     */
    unpublishFlow: async (id: string): Promise<FlobyteFlow> => {
        return api.post<FlobyteFlow>(`/v1/flobyte/flows/${id}/unpublish`)
    },

    // ========== Flow Variables ==========

    /**
     * List flow variables
     */
    listFlowVariables: async (flowId: string): Promise<FlobyteFlowVariable[]> => {
        return api.get<FlobyteFlowVariable[]>(`/v1/flobyte/flows/${flowId}/variables`)
    },

    /**
     * Create a flow variable
     */
    createFlowVariable: async (flowId: string, request: CreateFlobyteVariableRequest): Promise<FlobyteFlowVariable> => {
        return api.post<FlobyteFlowVariable>(`/v1/flobyte/flows/${flowId}/variables`, request)
    },

    /**
     * Update a flow variable
     */
    updateFlowVariable: async (flowId: string, id: string, request: UpdateFlobyteVariableRequest): Promise<FlobyteFlowVariable> => {
        return api.patch<FlobyteFlowVariable>(`/v1/flobyte/flows/${flowId}/variables/${id}`, request)
    },

    /**
     * Delete a flow variable
     */
    deleteFlowVariable: async (flowId: string, id: string): Promise<void> => {
        return api.delete(`/v1/flobyte/flows/${flowId}/variables/${id}`)
    },

    // ========== Global Variables ==========

    /**
     * List global variables
     */
    listGlobalVariables: async (): Promise<FlobyteGlobalVariable[]> => {
        return api.get<FlobyteGlobalVariable[]>('/v1/flobyte/variables/global')
    },

    /**
     * Create a global variable
     */
    createGlobalVariable: async (request: CreateFlobyteVariableRequest): Promise<FlobyteGlobalVariable> => {
        return api.post<FlobyteGlobalVariable>('/v1/flobyte/variables/global', request)
    },

    /**
     * Update a global variable
     */
    updateGlobalVariable: async (id: string, request: UpdateFlobyteVariableRequest): Promise<FlobyteGlobalVariable> => {
        return api.patch<FlobyteGlobalVariable>(`/v1/flobyte/variables/global/${id}`, request)
    },

    /**
     * Delete a global variable
     */
    deleteGlobalVariable: async (id: string): Promise<void> => {
        return api.delete(`/v1/flobyte/variables/global/${id}`)
    },

    // ========== Flow Runs ==========

    /**
     * List flow runs
     */
    listFlowRuns: async (request: ListFlobyteFlowRunsRequest = {}): Promise<FlobyteFlowRunsResponse> => {
        return api.get<FlobyteFlowRunsResponse>('/v1/flobyte/flow-runs', request)
    },

    /**
     * Get a specific flow run by ID
     */
    getFlowRun: async (id: string): Promise<FlobyteFlowRun> => {
        return api.get<FlobyteFlowRun>(`/v1/flobyte/flow-runs/${id}`)
    },

    /**
     * Get flow statistics
     */
    getFlowStatistics: async (flowId: string): Promise<FlobyteFlowStatistics> => {
        return api.get<FlobyteFlowStatistics>(`/v1/flobyte/flows/${flowId}/statistics`)
    },

    /**
     * Delete a flow run
     */
    deleteFlowRun: async (id: string): Promise<void> => {
        return api.delete(`/v1/flobyte/flow-runs/${id}`)
    },
}

export interface FlobyteFlowVariable {
    id: string
    flowId: string
    projectId: string
    name: string
    value: string
    type: 'string' | 'number' | 'boolean' | 'json'
    description?: string
    created: string
    updated: string
}

export interface FlobyteGlobalVariable {
    id: string
    projectId: string
    name: string
    value: string
    type: 'string' | 'number' | 'boolean' | 'json'
    description?: string
    created: string
    updated: string
}

export interface CreateFlobyteVariableRequest {
    name: string
    value: string | number | boolean | object
    type: 'string' | 'number' | 'boolean' | 'json'
    description?: string
}

export interface UpdateFlobyteVariableRequest {
    name?: string
    value?: string | number | boolean | object
    type?: 'string' | 'number' | 'boolean' | 'json'
    description?: string
}

// ========== Flow Runs ==========

export enum FlobyteFlowRunStatus {
    RUNNING = 'RUNNING',
    SUCCEEDED = 'SUCCEEDED',
    FAILED = 'FAILED',
    TIMEOUT = 'TIMEOUT',
    INTERNAL_ERROR = 'INTERNAL_ERROR',
    QUEUED = 'QUEUED',
}

export interface FlobyteFlowRun {
    id: string
    projectId: string
    flowId: string
    status: FlobyteFlowRunStatus
    duration?: number
    startTime: string
    finishTime?: string
    error?: string
    failedNodeId?: string
    failedNodeName?: string
    result?: string
    executionData?: string
    chatId?: string
    incomingInput?: string
    created: string
    updated: string
}

export interface ListFlobyteFlowRunsRequest {
    flowId?: string
    status?: FlobyteFlowRunStatus
    limit?: number
    cursor?: string
}

export interface FlobyteFlowRunsResponse {
    data: FlobyteFlowRun[]
    nextCursor?: string
}

export interface FlobyteFlowStatistics {
    total: number
    succeeded: number
    failed: number
    running: number
    averageDuration?: number
}

