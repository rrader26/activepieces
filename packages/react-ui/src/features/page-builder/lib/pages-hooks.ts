/**
 * Pages Hooks
 * 
 * React Query hooks for pages API.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pagesApi, PageDefinition, PageSummary, CreatePageRequest, UpdatePageRequest, GetFlowDataParams } from './pages-api'

/**
 * Query keys for pages
 */
export const pagesKeys = {
    all: ['pages'] as const,
    lists: (applicationId?: string) => [...pagesKeys.all, 'list', applicationId] as const,
    list: (filters?: string) => [...pagesKeys.lists(), { filters }] as const,
    details: () => [...pagesKeys.all, 'detail'] as const,
    detail: (id: string) => [...pagesKeys.details(), id] as const,
    published: () => [...pagesKeys.all, 'published'] as const,
    flowData: () => [...pagesKeys.all, 'flowData'] as const,
    flowDataList: (params?: GetFlowDataParams) => [...pagesKeys.flowData(), params] as const,
}

/**
 * Hook to list all pages
 */
export function usePages(applicationId?: string) {
    return useQuery({
        queryKey: pagesKeys.lists(applicationId),
        queryFn: () => pagesApi.listPages(applicationId),
    })
}

/**
 * Hook to get a page by ID
 */
export function usePage(id: string | null, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: pagesKeys.detail(id!),
        queryFn: () => pagesApi.getPage(id!),
        enabled: options?.enabled !== undefined ? options.enabled : !!id,
    })
}

/**
 * Hook to get published pages
 */
export function usePublishedPages() {
    return useQuery({
        queryKey: pagesKeys.published(),
        queryFn: () => pagesApi.getPublishedPages(),
    })
}

/**
 * Hook to create a page
 */
export function useCreatePage() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (data: CreatePageRequest) => pagesApi.createPage(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
        },
    })
}

/**
 * Hook to update a page
 */
export function useUpdatePage() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: UpdatePageRequest }) =>
            pagesApi.updatePage(id, data),
        onSuccess: (updatedPage, variables) => {
            // Update the cache with the response data immediately
            queryClient.setQueryData(pagesKeys.detail(variables.id), updatedPage)
            // Invalidate lists and published, but don't invalidate the detail query since we just set it
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
            queryClient.invalidateQueries({ queryKey: pagesKeys.published() })
            // Don't invalidate the detail query - we already have the updated data
        },
    })
}

/**
 * Hook to delete a page
 */
export function useDeletePage() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => pagesApi.deletePage(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
            queryClient.invalidateQueries({ queryKey: pagesKeys.published() })
        },
    })
}

/**
 * Hook to publish a page
 */
export function usePublishPage() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => pagesApi.publishPage(id),
        onSuccess: (_, id) => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
            queryClient.invalidateQueries({ queryKey: pagesKeys.detail(id) })
            queryClient.invalidateQueries({ queryKey: pagesKeys.published() })
        },
    })
}

/**
 * Hook to unpublish a page
 */
export function useUnpublishPage() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => pagesApi.unpublishPage(id),
        onSuccess: (_, id) => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
            queryClient.invalidateQueries({ queryKey: pagesKeys.detail(id) })
            queryClient.invalidateQueries({ queryKey: pagesKeys.published() })
        },
    })
}

/**
 * Hook to get flow data for a page or flow
 */
export function useFlowData(params?: GetFlowDataParams, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: pagesKeys.flowDataList(params),
        queryFn: () => pagesApi.getFlowData(params),
        enabled: options?.enabled !== undefined ? options.enabled : true,
        refetchInterval: 5000, // Refetch every 5 seconds to get new flow data
    })
}

/**
 * Hook to delete flow data
 */
export function useDeleteFlowData() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => pagesApi.deleteFlowData(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.flowData() })
        },
    })
}

