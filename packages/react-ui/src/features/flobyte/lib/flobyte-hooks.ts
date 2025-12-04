import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { flobyteApi, FlobyteFlow, CreateFlobyteFlowRequest, UpdateFlobyteFlowRequest, ExecuteFlowRequest, FlobyteFlowVariable, FlobyteGlobalVariable, CreateFlobyteVariableRequest, UpdateFlobyteVariableRequest, FlobyteFlowRun, ListFlobyteFlowRunsRequest, FlobyteFlowRunStatus, FlobyteFlowStatistics } from './flobyte-api'

const flobyteKeys = {
    all: ['flobyte'] as const,
    flows: () => [...flobyteKeys.all, 'flows'] as const,
    flow: (id: string) => [...flobyteKeys.flows(), id] as const,
    nodes: () => [...flobyteKeys.all, 'nodes'] as const,
    credentials: () => [...flobyteKeys.all, 'credentials'] as const,
    flowRuns: () => [...flobyteKeys.all, 'flow-runs'] as const,
    flowRun: (id: string) => [...flobyteKeys.flowRuns(), id] as const,
    flowStatistics: (flowId: string) => [...flobyteKeys.flow(flowId), 'statistics'] as const,
}

/**
 * Hook to list all Flobyte flows
 */
export const useFlobyteFlows = () => {
    return useQuery({
        queryKey: flobyteKeys.flows(),
        queryFn: () => flobyteApi.listFlows(),
    })
}

/**
 * Hook to get a specific Flobyte flow
 */
export const useFlobyteFlow = (id: string | undefined) => {
    return useQuery({
        queryKey: flobyteKeys.flow(id || ''),
        queryFn: () => flobyteApi.getFlow(id!),
        enabled: !!id,
    })
}

/**
 * Hook to get available nodes
 */
export const useFlobyteNodes = () => {
    return useQuery({
        queryKey: flobyteKeys.nodes(),
        queryFn: () => flobyteApi.getNodes(),
    })
}

/**
 * Hook to get a specific Flobyte node by name
 */
export const useFlobyteNode = (name: string | undefined) => {
    return useQuery({
        queryKey: [...flobyteKeys.nodes(), name],
        queryFn: () => flobyteApi.getNode(name!),
        enabled: !!name,
    })
}

/**
 * Hook to get available credentials
 */
export const useFlobyteCredentials = () => {
    return useQuery({
        queryKey: flobyteKeys.credentials(),
        queryFn: () => flobyteApi.getCredentials(),
    })
}

/**
 * Hook to create a new Flobyte flow
 */
export const useCreateFlobyteFlow = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (request: CreateFlobyteFlowRequest) => flobyteApi.createFlow(request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flows() })
        },
    })
}

/**
 * Hook to update a Flobyte flow
 */
export const useUpdateFlobyteFlow = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, request }: { id: string; request: UpdateFlobyteFlowRequest }) =>
            flobyteApi.updateFlow(id, request),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flows() })
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flow(data.id) })
        },
    })
}

/**
 * Hook to delete a Flobyte flow
 */
export const useDeleteFlobyteFlow = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.deleteFlow(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flows() })
        },
    })
}

/**
 * Hook to execute a Flobyte flow
 */
export const useExecuteFlobyteFlow = () => {
    return useMutation({
        mutationFn: ({ id, request }: { id: string; request: ExecuteFlowRequest }) =>
            flobyteApi.executeFlow(id, request),
    })
}

/**
 * Hook to get async options for a node parameter
 */
export const useFlobyteNodeOptions = (nodeName: string | undefined, enabled: boolean = false) => {
    return useQuery({
        queryKey: [...flobyteKeys.nodes(), nodeName, 'options'],
        queryFn: () => flobyteApi.getNodeOptions(nodeName!, {
            loadMethod: '',
            nodeData: {},
        }),
        enabled: enabled && !!nodeName,
    })
}

/**
 * Hook to test a single node
 */
export const useTestFlobyteNode = () => {
    return useMutation({
        mutationFn: ({ nodeName, request }: { 
            nodeName: string
            request: { inputs: Record<string, any>; credentials?: Record<string, any> }
        }) => flobyteApi.testNode(nodeName, request),
    })
}

/**
 * Hook to get Activepieces connections for Flobyte nodes
 */
export const useFlobyteConnections = (pieceName?: string) => {
    return useQuery({
        queryKey: [...flobyteKeys.all, 'connections', pieceName],
        queryFn: () => flobyteApi.getConnections(pieceName),
    })
}

/**
 * Hook to publish a Flobyte flow
 */
export const usePublishFlobyteFlow = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.publishFlow(id),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flows() })
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flow(data.id) })
        },
    })
}

/**
 * Hook to unpublish a Flobyte flow
 */
export const useUnpublishFlobyteFlow = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.unpublishFlow(id),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flows() })
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flow(data.id) })
        },
    })
}

// ========== Flow Variables ==========

const flowVariableKeys = {
    all: (flowId: string) => [...flobyteKeys.flow(flowId), 'variables'] as const,
}

/**
 * Hook to list flow variables
 */
export const useFlobyteFlowVariables = (flowId: string | undefined) => {
    return useQuery({
        queryKey: flowVariableKeys.all(flowId || ''),
        queryFn: () => flobyteApi.listFlowVariables(flowId!),
        enabled: !!flowId,
    })
}

/**
 * Hook to create a flow variable
 */
export const useCreateFlobyteFlowVariable = (flowId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (request: CreateFlobyteVariableRequest) => flobyteApi.createFlowVariable(flowId, request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flowVariableKeys.all(flowId) })
        },
    })
}

/**
 * Hook to update a flow variable
 */
export const useUpdateFlobyteFlowVariable = (flowId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, request }: { id: string; request: UpdateFlobyteVariableRequest }) =>
            flobyteApi.updateFlowVariable(flowId, id, request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flowVariableKeys.all(flowId) })
        },
    })
}

/**
 * Hook to delete a flow variable
 */
export const useDeleteFlobyteFlowVariable = (flowId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.deleteFlowVariable(flowId, id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flowVariableKeys.all(flowId) })
        },
    })
}

// ========== Global Variables ==========

const globalVariableKeys = {
    all: () => [...flobyteKeys.all, 'variables', 'global'] as const,
}

/**
 * Hook to list global variables
 */
export const useFlobyteGlobalVariables = () => {
    return useQuery({
        queryKey: globalVariableKeys.all(),
        queryFn: () => flobyteApi.listGlobalVariables(),
    })
}

/**
 * Hook to create a global variable
 */
export const useCreateFlobyteGlobalVariable = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (request: CreateFlobyteVariableRequest) => flobyteApi.createGlobalVariable(request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: globalVariableKeys.all() })
        },
    })
}

/**
 * Hook to update a global variable
 */
export const useUpdateFlobyteGlobalVariable = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, request }: { id: string; request: UpdateFlobyteVariableRequest }) =>
            flobyteApi.updateGlobalVariable(id, request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: globalVariableKeys.all() })
        },
    })
}

/**
 * Hook to delete a global variable
 */
export const useDeleteFlobyteGlobalVariable = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.deleteGlobalVariable(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: globalVariableKeys.all() })
        },
    })
}

// ========== Flow Runs ==========

/**
 * Hook to list flow runs
 */
export const useFlobyteFlowRuns = (request: ListFlobyteFlowRunsRequest = {}) => {
    return useQuery({
        queryKey: [...flobyteKeys.flowRuns(), request],
        queryFn: () => flobyteApi.listFlowRuns(request),
    })
}

/**
 * Hook to get a specific flow run
 */
export const useFlobyteFlowRun = (id: string | undefined) => {
    return useQuery({
        queryKey: flobyteKeys.flowRun(id || ''),
        queryFn: () => flobyteApi.getFlowRun(id!),
        enabled: !!id,
    })
}

/**
 * Hook to get flow statistics
 */
export const useFlobyteFlowStatistics = (flowId: string | undefined) => {
    return useQuery({
        queryKey: flobyteKeys.flowStatistics(flowId || ''),
        queryFn: () => flobyteApi.getFlowStatistics(flowId!),
        enabled: !!flowId,
    })
}

/**
 * Hook to delete a flow run
 */
export const useDeleteFlobyteFlowRun = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => flobyteApi.deleteFlowRun(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: flobyteKeys.flowRuns() })
        },
    })
}

