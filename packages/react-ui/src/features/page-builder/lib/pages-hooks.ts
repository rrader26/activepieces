/**
 * Pages Hooks
 * 
 * React Query hooks for pages API.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pagesApi, PageDefinition, PageSummary, CreatePageRequest, UpdatePageRequest } from './pages-api'

/**
 * Query keys for pages
 */
export const pagesKeys = {
    all: ['pages'] as const,
    lists: () => [...pagesKeys.all, 'list'] as const,
    list: (filters?: string) => [...pagesKeys.lists(), { filters }] as const,
    details: () => [...pagesKeys.all, 'detail'] as const,
    detail: (id: string) => [...pagesKeys.details(), id] as const,
    published: () => [...pagesKeys.all, 'published'] as const,
}

/**
 * Hook to list all pages
 */
export function usePages() {
    return useQuery({
        queryKey: pagesKeys.lists(),
        queryFn: () => pagesApi.listPages(),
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
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: pagesKeys.lists() })
            queryClient.invalidateQueries({ queryKey: pagesKeys.detail(variables.id) })
            queryClient.invalidateQueries({ queryKey: pagesKeys.published() })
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

