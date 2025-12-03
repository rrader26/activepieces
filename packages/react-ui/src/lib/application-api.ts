/**
 * Application API
 * 
 * API client for managing applications within a platform.
 */

import { api } from './api'

export interface Application {
    id: string
    platformId: string
    projectId: string
    name: string
    description?: string
    slug: string
    active: boolean
    metadata?: Record<string, any>
    created: string
    updated: string
}

export interface CreateApplicationRequest {
    name: string
    description?: string
    slug: string
    metadata?: Record<string, any>
}

export interface UpdateApplicationRequest {
    name?: string
    description?: string
    slug?: string
    active?: boolean
    metadata?: Record<string, any>
}

export interface ListApplicationsResponse {
    data: Application[]
    nextCursor?: string
}

export const applicationApi = {
    /**
     * List all applications for the current platform
     */
    async list(options?: { cursor?: string; limit?: number }): Promise<ListApplicationsResponse> {
        const params = new URLSearchParams()
        if (options?.cursor) params.append('cursor', options.cursor)
        if (options?.limit) params.append('limit', options.limit.toString())
        const query = params.toString()
        return api.get(`/v1/applications${query ? `?${query}` : ''}`)
    },

    /**
     * Get application by ID
     */
    async get(id: string): Promise<Application> {
        return api.get(`/v1/applications/${id}`)
    },

    /**
     * Create a new application
     */
    async create(data: CreateApplicationRequest): Promise<Application> {
        return api.post('/v1/applications', data)
    },

    /**
     * Update an application
     */
    async update(id: string, data: UpdateApplicationRequest): Promise<Application> {
        return api.patch(`/v1/applications/${id}`, data)
    },

    /**
     * Delete an application
     */
    async delete(id: string): Promise<void> {
        return api.delete(`/v1/applications/${id}`)
    },
}

