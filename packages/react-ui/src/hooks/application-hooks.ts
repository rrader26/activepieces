/**
 * Application Hooks
 * 
 * React Query hooks for managing applications.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { applicationApi, type Application, type CreateApplicationRequest, type UpdateApplicationRequest } from '@/lib/application-api'

export const applicationHooks = {
    /**
     * Hook to list all applications
     */
    useApplications: (options?: { cursor?: string; limit?: number; retry?: boolean }) => {
        // Normalize options to ensure consistent query keys
        // Only include cursor and limit in the key, not retry (which is a query option, not a data parameter)
        const queryOptions = options && (options.cursor || options.limit) ? {
            cursor: options.cursor,
            limit: options.limit,
        } : undefined
        return useQuery<{ data: Application[]; nextCursor?: string }, Error>({
            queryKey: ['applications', queryOptions],
            queryFn: () => applicationApi.list(queryOptions),
            retry: options?.retry !== false, // Default to true, but allow disabling
            retryOnMount: false, // Don't retry when component mounts
            refetchOnWindowFocus: false, // Don't refetch on window focus
            refetchOnMount: true, // Refetch when component mounts (after invalidation)
            staleTime: 0, // Always consider data stale so it refetches after invalidation
        })
    },

    /**
     * Hook to get a single application
     */
    useApplication: (id: string | null | undefined) => {
        return useQuery<Application, Error>({
            queryKey: ['application', id],
            queryFn: () => applicationApi.get(id!),
            enabled: !!id,
        })
    },

    /**
     * Hook to create an application
     */
    useCreateApplication: () => {
        const queryClient = useQueryClient()
        return useMutation<Application, Error, CreateApplicationRequest>({
            mutationFn: (data) => applicationApi.create(data),
            onSuccess: async () => {
                // Invalidate all application queries (this marks them as stale)
                queryClient.invalidateQueries({ 
                    queryKey: ['applications'],
                    exact: false, // Match all queries starting with 'applications'
                })
                // Explicitly refetch to ensure the dropdown updates immediately
                // This will refetch all queries that match the key and are currently being observed
                await queryClient.refetchQueries({ 
                    queryKey: ['applications'],
                    exact: false,
                })
            },
        })
    },

    /**
     * Hook to update an application
     */
    useUpdateApplication: () => {
        const queryClient = useQueryClient()
        return useMutation<Application, Error, { id: string; data: UpdateApplicationRequest }>({
            mutationFn: ({ id, data }) => applicationApi.update(id, data),
            onSuccess: (_, variables) => {
                queryClient.invalidateQueries({ queryKey: ['applications'] })
                queryClient.invalidateQueries({ queryKey: ['application', variables.id] })
            },
        })
    },

    /**
     * Hook to delete an application
     */
    useDeleteApplication: () => {
        const queryClient = useQueryClient()
        return useMutation<void, Error, string>({
            mutationFn: (id) => applicationApi.delete(id),
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['applications'] })
            },
        })
    },
}

