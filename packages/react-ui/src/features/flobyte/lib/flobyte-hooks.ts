import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { flobyteApi, FlobyteFlow, CreateFlobyteFlowRequest, UpdateFlobyteFlowRequest, ExecuteFlowRequest } from './flobyte-api'

const flobyteKeys = {
    all: ['flobyte'] as const,
    flows: () => [...flobyteKeys.all, 'flows'] as const,
    flow: (id: string) => [...flobyteKeys.flows(), id] as const,
    nodes: () => [...flobyteKeys.all, 'nodes'] as const,
    credentials: () => [...flobyteKeys.all, 'credentials'] as const,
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

