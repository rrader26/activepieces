import { api } from '@/lib/api'

export interface FlobyteFlow {
    id: string
    name: string
    projectId: string
    flowData: string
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
        const response = await api.post<VariablesResponse>(`/v1/flobyte/flows/${flowId}/variables`, { nodeId })
        return response.variables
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
}

