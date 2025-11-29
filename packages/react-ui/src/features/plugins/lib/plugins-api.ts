/**
 * Plugins API Client
 * 
 * Frontend API for interacting with the plugin system
 */

import { api } from '../../../lib/api'

export interface PluginMetadata {
    name: string
    version: string
    description?: string
    author?: string
    dependencies?: string[]
}

export interface PluginInfo extends PluginMetadata {
    loaded: boolean
}

export interface PluginsListResponse {
    plugins: PluginInfo[]
    total: number
    loaded: number
}

export const pluginsApi = {
    /**
     * List all plugins
     */
    list: async (): Promise<PluginsListResponse> => {
        return api.get<PluginsListResponse>('/v1/plugins')
    },

    /**
     * Get plugin details
     */
    get: async (name: string): Promise<PluginInfo> => {
        return api.get<PluginInfo>(`/v1/plugins/${name}`)
    },

    /**
     * Get plugin routes
     */
    getRoutes: async (name: string): Promise<{ routes: string[] }> => {
        return api.get<{ routes: string[] }>(`/v1/plugins/${name}/routes`)
    },
}

