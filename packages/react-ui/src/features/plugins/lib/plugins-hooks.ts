/**
 * React Query hooks for plugins
 */

import { useQuery } from '@tanstack/react-query'
import { pluginsApi, PluginInfo, PluginsListResponse } from './plugins-api'

export const pluginsHooks = {
    queryKey: ['plugins'] as const,

    /**
     * List all plugins
     */
    useList: () => {
        return useQuery<PluginsListResponse>({
            queryKey: [...pluginsHooks.queryKey, 'list'],
            queryFn: () => pluginsApi.list(),
            staleTime: 30 * 1000, // 30 seconds
        })
    },

    /**
     * Get a specific plugin
     */
    useGet: (name: string) => {
        return useQuery<PluginInfo>({
            queryKey: [...pluginsHooks.queryKey, name],
            queryFn: () => pluginsApi.get(name),
            enabled: !!name,
            staleTime: 30 * 1000,
        })
    },

    /**
     * Get plugin routes
     */
    useRoutes: (name: string) => {
        return useQuery<{ routes: string[] }>({
            queryKey: [...pluginsHooks.queryKey, name, 'routes'],
            queryFn: () => pluginsApi.getRoutes(name),
            enabled: !!name,
            staleTime: 60 * 1000, // 1 minute
        })
    },
}

